<?php
/** Delete only explicitly opted-in NoticeCraft site data. */
if (!defined('WP_UNINSTALL_PLUGIN')) exit;
function noticecraft_uninstall_site() {
    if (!get_option('noticecraft_remove_on_uninstall')) return;
    // Include all statuses, including trash, without deleting unrelated posts or media.
    $statuses = array_keys(get_post_stati());
    do {
        $ids = get_posts(array('post_type'=>'noticecraft_notice','post_status'=>$statuses,'posts_per_page'=>100,'fields'=>'ids','no_found_rows'=>true,'suppress_filters'=>false));
        if (!$ids) break;
        $removed = 0;
        foreach ($ids as $id) if (wp_delete_post($id,true)) $removed++;
        if (!$removed) break;
    } while (count($ids) === 100);
    foreach (array('noticecraft_disabled','noticecraft_hide_admins','noticecraft_hide_404','noticecraft_hide_search','noticecraft_respect_motion','noticecraft_default_dismissal','noticecraft_prefix_migrated','noticecraft_first_used','noticecraft_remove_on_uninstall') as $key) delete_option($key);
    delete_transient('noticecraft_notices');
    // Review state is site-specific on multisite.
    delete_metadata('user', 0, 'noticecraft_review_until'.(is_multisite() ? '_'.get_current_blog_id() : ''), '', true);
}
if (is_multisite()) {
    $noticecraft_offset = 0;
    do {
        $noticecraft_sites = get_sites(array('fields'=>'ids','number'=>100,'offset'=>$noticecraft_offset));
        foreach ($noticecraft_sites as $noticecraft_site) { switch_to_blog((int)$noticecraft_site); noticecraft_uninstall_site(); restore_current_blog(); }
        $noticecraft_offset += count($noticecraft_sites);
    } while (count($noticecraft_sites) === 100);
} else noticecraft_uninstall_site();
