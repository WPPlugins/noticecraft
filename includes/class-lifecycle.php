<?php
if (!defined('ABSPATH')) exit;
/** Review reminders are local, optional and restricted to our own dashboard. */
final class NOTICECRAFT_Lifecycle {
    public function __construct() {
        add_action('admin_enqueue_scripts', array($this, 'deactivation_assets'));
        add_action('admin_init', array($this, 'activate'));
        add_action('admin_post_noticecraft_review', array($this, 'review_action'));
    }
    public function deactivation_assets($hook) {
        if ($hook !== 'plugins.php' || !current_user_can('activate_plugins')) return;
        wp_enqueue_script('noticecraft-deactivate', NOTICECRAFT_URL.'assets/deactivate.js',array(),NOTICECRAFT_ASSET_VERSION,true);
        wp_localize_script('noticecraft-deactivate','NOTICECRAFT_DEACTIVATE',array('plugin'=>plugin_basename(NOTICECRAFT_PATH.'noticecraft.php')));
    }
    public static function activate() {
        if (!get_option('noticecraft_first_used')) add_option('noticecraft_first_used', time(), '', false);
    }
    public static function deactivate() {
        // Permanent user content is deliberately retained on deactivation.
        delete_transient('noticecraft_notices');
    }
    private static function review_key() { return 'noticecraft_review_until'.(is_multisite() ? '_'.get_current_blog_id() : ''); }
    public static function review_notice($count) {
        if (!NOTICECRAFT_TEST_BUILD && (!$count || time() - (int)get_option('noticecraft_first_used', time()) < 2 * DAY_IN_SECONDS)) return;
        $state = (int)get_user_meta(get_current_user_id(), self::review_key(), true);
        if (NOTICECRAFT_TEST_BUILD) {
            $reset = wp_nonce_url(admin_url('admin-post.php?action=noticecraft_review&choice=reset'), 'noticecraft_review');
            echo '<p><a class="button" href="'.esc_url($reset).'">Reset review notice (testing only)</a></p>';
        }
        if ($state === -1 || $state > time()) return;
        echo '<section class="noticecraft-panel noticecraft-review"><div><h2>Enjoying NoticeCraft?</h2><p>Your honest feedback helps us improve NoticeCraft and keep developing free features.</p></div><div class="noticecraft-review-actions"><a class="noticecraft-btn" href="https://wordpress.org/support/plugin/noticecraft/reviews/#new-post" target="_blank" rel="noopener noreferrer">Leave a review</a>';
        foreach (array('later'=>'Maybe later', 'done'=>'Already reviewed', 'dismiss'=>'Dismiss') as $choice=>$label) {
            $url = wp_nonce_url(admin_url('admin-post.php?action=noticecraft_review&choice='.$choice), 'noticecraft_review');
            echo '<a class="button" href="'.esc_url($url).'">'.esc_html($label).'</a>';
        }
        echo '</div></section>';
    }
    public function review_action() {
        if (!current_user_can('manage_options')) wp_die('Not allowed');
        check_admin_referer('noticecraft_review');
        $choice = sanitize_key(wp_unslash($_GET['choice'] ?? ''));
        if (in_array($choice, array('later','done','dismiss'), true)) {
            update_user_meta(get_current_user_id(), self::review_key(), $choice === 'later' ? time()+(NOTICECRAFT_TEST_BUILD ? MINUTE_IN_SECONDS : 7*DAY_IN_SECONDS) : -1);
        }
        if (NOTICECRAFT_TEST_BUILD && $choice === 'reset') delete_user_meta(get_current_user_id(), self::review_key());
        wp_safe_redirect(admin_url('admin.php?page=noticecraft')); exit;
    }
}
