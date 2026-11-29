<?php
if (!defined('ABSPATH')) exit;
if (!class_exists('\\Elementor\\Widget_Base')) return;
class NOTICECRAFT_Elementor_Widget extends \Elementor\Widget_Base {
    public function get_name() { return 'noticecraft_notice'; }
    public function get_title() { return 'NoticeCraft'; }
    public function get_icon() { return 'noticecraft-elementor-icon'; }
    public function get_keywords() { return array('noticecraft','announcement','notification','ticker','banner','floating notice'); }
    public function get_categories() { return array('general'); }
    public function get_script_depends() { return array('noticecraft-front'); }
    public function get_style_depends() { return array('noticecraft-front'); }
    protected function is_dynamic_content(): bool { return true; }
    protected function register_controls() {
        $this->start_controls_section('noticecraft_content',array('label'=>'Notice'));
        $this->add_control('notice_id',array('label'=>'Select notice','type'=>\Elementor\Controls_Manager::SELECT,'options'=>array('0'=>'Select a notice')+NOTICECRAFT_Integrations::choices(),'default'=>'0','description'=>'Activate the selected notice in NoticeCraft. Manual placement takes priority over automatic placement on the same page for an eligible notice. To display multiple notices, create a new notice or duplicate an existing one and activate it.'));
        $this->end_controls_section();
        $this->start_controls_section('noticecraft_style',array('label'=>'Notice appearance','tab'=>\Elementor\Controls_Manager::TAB_STYLE));
        $selector='{{WRAPPER}} .noticecraft-shortcode > .noticecraft-notice';
        $this->add_responsive_control('notice_width',array('label'=>'Width','type'=>\Elementor\Controls_Manager::SLIDER,'size_units'=>array('%','px'),'range'=>array('%'=>array('min'=>10,'max'=>100),'px'=>array('min'=>100,'max'=>1500)),'selectors'=>array($selector=>'width: {{SIZE}}{{UNIT}} !important; max-width: 100%;')));
        $this->add_responsive_control('notice_align',array('label'=>'Alignment','type'=>\Elementor\Controls_Manager::CHOOSE,'options'=>array('left'=>array('title'=>'Left','icon'=>'eicon-h-align-left'),'center'=>array('title'=>'Center','icon'=>'eicon-h-align-center'),'right'=>array('title'=>'Right','icon'=>'eicon-h-align-right')),'selectors_dictionary'=>array('left'=>'flex-start','center'=>'center','right'=>'flex-end'),'selectors'=>array('{{WRAPPER}} .noticecraft-shortcode'=>'justify-content: {{VALUE}};')));
        foreach(array('background'=>'Background','text'=>'Text','accent'=>'Button background') as $key=>$label){
            $var=$key==='background'?'bg':$key;
            $this->add_control('notice_'.$key,array('label'=>$label,'type'=>\Elementor\Controls_Manager::COLOR,'selectors'=>array($selector=>'--noticecraft-'.$var.': {{VALUE}} !important;')));
        }
        $this->add_responsive_control('notice_padding',array('label'=>'Padding','type'=>\Elementor\Controls_Manager::DIMENSIONS,'size_units'=>array('px','em'),'selectors'=>array($selector.' .noticecraft-inner'=>'padding: {{TOP}}{{UNIT}} {{RIGHT}}{{UNIT}} {{BOTTOM}}{{UNIT}} {{LEFT}}{{UNIT}};')));
        $this->add_responsive_control('notice_radius',array('label'=>'Corner radius','type'=>\Elementor\Controls_Manager::DIMENSIONS,'size_units'=>array('px','%'),'selectors'=>array($selector=>'border-radius: {{TOP}}{{UNIT}} {{RIGHT}}{{UNIT}} {{BOTTOM}}{{UNIT}} {{LEFT}}{{UNIT}};')));
        $this->add_group_control(\Elementor\Group_Control_Typography::get_type(),array('name'=>'notice_typography','selector'=>$selector.' .noticecraft-message, '.$selector.' .noticecraft-ticker-message'));
        $this->add_group_control(\Elementor\Group_Control_Border::get_type(),array('name'=>'notice_border','selector'=>$selector));
        $this->end_controls_section();
    }
    protected function render() {
        $id=absint($this->get_settings_for_display('notice_id'));
        $editing=\Elementor\Plugin::$instance->editor->is_edit_mode();
        if ($editing && current_user_can('edit_posts')) {
            $item=NOTICECRAFT_Frontend::notice_data($id);
            if ($item) {
                // Saved design preview only; public visibility is still decided by the REST endpoint.
                echo '<div class="noticecraft-shortcode noticecraft-elementor-preview" data-noticecraft-preview="'.esc_attr(wp_json_encode($item)).'"></div>';
            } else echo '<p>Select a saved NoticeCraft notice.</p>';
            return;
        }
        if ($id) echo do_shortcode('[noticecraft id="'.$id.'"]'); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Shared shortcode escapes its output.
    }
}
