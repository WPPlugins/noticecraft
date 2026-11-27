<?php
if (!defined('ABSPATH')) exit;
final class NOTICECRAFT_Frontend {
    public function __construct(){add_action('wp_enqueue_scripts',array($this,'enqueue'));add_action('rest_api_init',array($this,'register_route'));}
    // Load only the small loader; current notices are fetched separately so cached pages
    // cannot keep showing notices that have been deleted or disabled.
    public function enqueue(){
        if (is_admin() || is_feed()) return;
        wp_enqueue_script('noticecraft-front', NOTICECRAFT_URL.'assets/front.js', array(), NOTICECRAFT_ASSET_VERSION, true);
        wp_add_inline_script('noticecraft-front', 'window.NOTICECRAFT_PUBLIC_CONFIG='.wp_json_encode(array(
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
    public function get_notices(){
        $posts=get_posts(array('post_type'=>'noticecraft_notice','post_status'=>'publish','posts_per_page'=>100,'no_found_rows'=>true));
        $items=array();
        $now=current_time('timestamp');
        foreach($posts as $p){
            if(!get_post_meta($p->ID,'_noticecraft_enabled',true))continue;
            $type=get_post_meta($p->ID,'_noticecraft_type',true);
            $template=NOTICECRAFT_Templates::find($type,get_post_meta($p->ID,'_noticecraft_template',true));
            if(!$template)continue;
            $opts=array_merge(NOTICECRAFT_Templates::defaults($type),(array)get_post_meta($p->ID,'_noticecraft_options',true));
            if(!empty($opts['start'])&&strtotime($opts['start'])>$now)continue;
            if(!empty($opts['end'])&&strtotime($opts['end'])<$now)continue;
            $items[]=array('id'=>$p->ID,'type'=>$type,'template'=>$template,'options'=>$opts);
        }
        $response=rest_ensure_response($items);
        $response->header('Cache-Control','no-store, no-cache, must-revalidate, max-age=0');
        $response->header('Pragma','no-cache');
        return $response;
    }
}
