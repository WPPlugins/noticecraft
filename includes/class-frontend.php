<?php
if (!defined('ABSPATH')) exit;
final class NOTICECRAFT_Frontend {
    public function __construct(){add_shortcode('noticecraft',array($this,'shortcode'));add_action('wp_enqueue_scripts',array($this,'enqueue'));add_action('rest_api_init',array($this,'register_route'));}
    // Load only the small loader; current notices are fetched separately so cached pages
    // cannot keep showing notices that have been deleted or disabled.
    public function enqueue(){
        if (is_admin() || is_feed()) return;
        wp_enqueue_script('noticecraft-front', NOTICECRAFT_URL.'assets/front.js', array(), NOTICECRAFT_ASSET_VERSION, true);
        wp_add_inline_script('noticecraft-front', 'window.NOTICECRAFT_PUBLIC_CONFIG='.wp_json_encode(array(
            'page_id'=>is_singular()?get_queried_object_id():0,'home'=>is_front_page(),
            'endpoint'=>esc_url_raw(rest_url('noticecraft/v1/notices')),
            'css'=>esc_url_raw(NOTICECRAFT_URL.'assets/front.css?ver='.rawurlencode(NOTICECRAFT_ASSET_VERSION))
        )).';', 'before');
    }
    public function register_route(){
        register_rest_route('noticecraft/v1','/notices',array(
            'methods'=>'GET',
            'callback'=>array($this,'get_notices'),
            'permission_callback'=>'__return_true',
        ));
    }
    public function shortcode($atts){
        $atts=shortcode_atts(array('id'=>0),$atts,'noticecraft');
        return '<div class="noticecraft-shortcode" data-noticecraft-id="'.esc_attr((string)absint($atts['id'])).'"></div>';
    }
    public function get_notices($request){
        $posts=get_posts(array('post_type'=>'noticecraft_notice','post_status'=>'publish','posts_per_page'=>100,'no_found_rows'=>true));
        $items=array();
        $now=current_datetime()->getTimestamp();
        $page_id=absint($request->get_param('page_id'));
        $home=rest_sanitize_boolean($request->get_param('home'));
        if(get_option('noticecraft_disabled'))$posts=array();
        foreach($posts as $p){
            if(!get_post_meta($p->ID,'_noticecraft_enabled',true))continue;
            $type=get_post_meta($p->ID,'_noticecraft_type',true);
            $template=NOTICECRAFT_Templates::find($type,get_post_meta($p->ID,'_noticecraft_template',true));
            if(!$template)continue;
            $opts=array_merge(NOTICECRAFT_Templates::defaults($type),(array)get_post_meta($p->ID,'_noticecraft_options',true));
            if (NOTICECRAFT_Schedule::status($opts, $now) !== 'Active') continue;
            $excluded=array_map('absint',array_filter(explode(',',(string)$opts['exclude_ids'])));
            if(in_array($page_id,$excluded,true))continue;
            $included=array_map('absint',array_filter(explode(',',(string)$opts['include_ids'])));
            if($opts['target']==='home'&&!$home)continue;
            if($opts['target']==='selected'&&!in_array($page_id,$included,true))continue;
            $items[]=array('id'=>$p->ID,'type'=>$type,'template'=>$template,'options'=>$opts);
        }
        usort($items,function($a,$b){return ((int)$b['options']['priority'] <=> (int)$a['options']['priority']) ?: ($a['id'] <=> $b['id']);});
        $response=rest_ensure_response($items);
        $response->header('Cache-Control','no-store, no-cache, must-revalidate, max-age=0');
        $response->header('Pragma','no-cache');
        return $response;
    }
}
