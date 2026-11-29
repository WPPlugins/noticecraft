/* Keep deactivation simple and preserve permanent content. */
document.addEventListener('click',function(event){
    const link=event.target.closest('a');
    if(!link || !window.NOTICECRAFT_DEACTIVATE)return;
    const row=link.closest('tr[data-plugin]');
    if(!row || row.dataset.plugin!==NOTICECRAFT_DEACTIVATE.plugin || !link.closest('.deactivate'))return;
    if(!window.confirm('Deactivate NoticeCraft? Your notices will stop displaying. Saved notices and settings will be kept. Permanent cleanup on deletion can be configured in NoticeCraft General Settings.'))event.preventDefault();
});
