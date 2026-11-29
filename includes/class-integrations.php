<?php
if (!defined('ABSPATH')) exit;
/** Both page builders use the existing shortcode rendering pipeline. */
final class NOTICECRAFT_Integrations {
    public function __construct() {
        add_action('init', array($this,'register_block'));
        add_action('elementor/widgets/register', array($this,'register_widget'));
        add_action('elementor/editor/after_enqueue_styles', array($this,'widget_icon'));
        add_action('enqueue_block_assets', array($this,'block_styles')); 
    }
    public static function choices() {
        $choices = array();
        foreach (get_posts(array('post_type'=>'noticecraft_notice','post_status'=>'publish','posts_per_page'=>-1,'orderby'=>'title','order'=>'ASC')) as $post) {
            $choices[$post->ID] = $post->post_title;
        }
        return $choices;
    }
    public function register_block() {
        wp_register_script('noticecraft-block',NOTICECRAFT_URL.'assets/block.js',array('wp-blocks','wp-element','wp-components','wp-block-editor','noticecraft-front'),NOTICECRAFT_ASSET_VERSION,true);
        if (is_admin() && current_user_can('edit_posts')) {
            $choices = array(array('label'=>'Select a notice','value'=>'0'));
             $previews = array();
            foreach (self::choices() as $id=>$title) {
                if (!current_user_can('edit_post', $id)) continue;
                $choices[] = array('label'=>$title,'value'=>(string)$id);
                $item = NOTICECRAFT_Frontend::notice_data($id);
                if ($item) $previews[$id] = $item;
            }
            wp_localize_script('noticecraft-block','NOTICECRAFT_BLOCK',array('choices'=>$choices,'previews'=>$previews));
        }
        register_block_type('noticecraft/notice',array('api_version'=>2,'editor_script'=>'noticecraft-block','attributes'=>array('noticeId'=>array('type'=>'number','default'=>0),'noticeWidth'=>array('type'=>'number','default'=>100),'noticeAlignment'=>array('type'=>'string','default'=>'center')),'render_callback'=>array($this,'render_block')));
    }
    public function render_block($attributes) {
        $id = absint($attributes['noticeId'] ?? 0);
        if (!$id) return '';
        $width = max(10, min(100, absint($attributes['noticeWidth'] ?? 100)));
        $alignment = $attributes['noticeAlignment'] ?? 'center';
        $positions = array('left'=>'flex-start','center'=>'center','right'=>'flex-end');
        $position = $positions[$alignment] ?? 'center';
        $style = 'display:flex;justify-content:'.$position.';--noticecraft-block-width:'.$width.'%;';
        return '<div class="noticecraft-block-layout" style="'.esc_attr($style).'">'.do_shortcode('[noticecraft id="'.$id.'"]').'</div>'; 
    }
    public function block_styles() {
        if (is_admin()) wp_enqueue_style('noticecraft-front');
    }
    public function widget_icon() {
        wp_enqueue_style('noticecraft-elementor-icon', NOTICECRAFT_URL.'assets/elementor-icon.css', array(), NOTICECRAFT_ASSET_VERSION);
    }
    public function register_widget($manager) {
        if (!class_exists('\\Elementor\\Widget_Base')) return;
        require_once NOTICECRAFT_PATH.'includes/class-elementor-widget.php';
        $manager->register(new NOTICECRAFT_Elementor_Widget());
    }
}
