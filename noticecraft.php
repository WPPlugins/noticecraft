<?php
/**
 * Plugin Name: NoticeCraft
 * Description: Create announcement bars, scrolling tickers, and floating notices with live templates.
 * Version: 1.0.3
 * Requires at least: 6.2
 * Requires PHP: 7.4
 * Author: Cresario
 * License: GPLv2 or later
 * Text Domain: noticecraft
 */
if (!defined('ABSPATH')) { exit; }
define('NOTICECRAFT_VERSION','1.0.3');
define('NOTICECRAFT_ASSET_VERSION','1.0.3.11');
define('NOTICECRAFT_TEST_BUILD', false); // Production review reminder timing.
define('NOTICECRAFT_PATH',plugin_dir_path(__FILE__));
define('NOTICECRAFT_URL',plugin_dir_url(__FILE__));
require_once NOTICECRAFT_PATH.'includes/class-templates.php';
require_once NOTICECRAFT_PATH.'includes/class-schedule.php';
require_once NOTICECRAFT_PATH.'includes/class-admin.php';
require_once NOTICECRAFT_PATH.'includes/class-frontend.php';
add_action('init',function(){register_post_type('noticecraft_notice',array('labels'=>array('name'=>'Notices','singular_name'=>'Notice'),'public'=>false,'show_ui'=>false,'supports'=>array('title'),'capability_type'=>'post'));});
new NOTICECRAFT_Admin();
new NOTICECRAFT_Frontend();

/** Preserve notices created by pre-release builds using the former short prefix. */
function noticecraft_migrate_legacy_notices() {
    if (!current_user_can('manage_options') || get_option('noticecraft_prefix_migrated')) {
        return;
    }
    register_post_type('nc_notice', array('public' => false, 'show_ui' => false));
    $ids = get_posts(array('post_type' => 'nc_notice', 'post_status' => 'any', 'posts_per_page' => -1, 'fields' => 'ids'));
    $success = true;
    foreach ($ids as $id) {
        foreach (array('type', 'template', 'options', 'enabled') as $key) {
            if (metadata_exists('post', $id, '_nc_' . $key) && !metadata_exists('post', $id, '_noticecraft_' . $key)) {
                update_post_meta($id, '_noticecraft_' . $key, wp_slash(get_post_meta($id, '_nc_' . $key, true)));
            }
        }
        if (is_wp_error(wp_update_post(array('ID' => $id, 'post_type' => 'noticecraft_notice'), true))) {
            $success = false;
        }
    }
    unregister_post_type('nc_notice');
    if ($success) {
        update_option('noticecraft_prefix_migrated', 1, false);
    }
}
add_action('admin_init', 'noticecraft_migrate_legacy_notices');

require_once NOTICECRAFT_PATH.'includes/class-lifecycle.php';
register_activation_hook(__FILE__, array('NOTICECRAFT_Lifecycle', 'activate'));
register_deactivation_hook(__FILE__, array('NOTICECRAFT_Lifecycle', 'deactivate'));
new NOTICECRAFT_Lifecycle();

require_once NOTICECRAFT_PATH.'includes/class-integrations.php';
new NOTICECRAFT_Integrations();
