/* NoticeCraft block editor, editable source. */
(function(wp){
    const h = wp.element.createElement;
    const {useEffect, useRef} = wp.element;
    const {InspectorControls, useBlockProps} = wp.blockEditor;
    const {SelectControl, RangeControl, PanelBody} = wp.components;
    const data = window.NOTICECRAFT_BLOCK || {choices:[],previews:{}};
    const positions = {left:'flex-start',center:'center',right:'flex-end'};
    function Preview({item}) {
        const ref = useRef(null);
        useEffect(() => {
            const slot = ref.current;
            if (!slot || !item) return;
            const render = window.NOTICECRAFT_RENDER;
            if (!render) return;
            const notice = render({...item,options:{...item.options,devices:'all',noticecraft_live_preview:true}},true);
            notice.classList.remove('noticecraft-sticky');
            notice.classList.add('noticecraft-inline');
            notice.style.width = '';
            // Preview links and close controls must not navigate or dismiss the saved notice.
            notice.addEventListener('click',event=>event.preventDefault(),true);
            const close = notice.querySelector('.noticecraft-close');
            if (close) close.disabled = true;
            slot.replaceChildren(notice);
            return () => slot.replaceChildren();
        },[item]);
        return h('div',{ref,className:'noticecraft-shortcode noticecraft-block-preview'});
    }
    wp.blocks.registerBlockType('noticecraft/notice',{
        apiVersion:2,title:'NoticeCraft',icon:'megaphone',category:'widgets',
        keywords:['announcement','ticker','notification'],
        attributes:{noticeId:{type:'number',default:0},noticeWidth:{type:'number',default:100},noticeAlignment:{type:'string',default:'center'}},
        edit:function(props){
            const a = props.attributes;
            const item = data.previews && data.previews[a.noticeId];
            const width = Math.min(100,Math.max(10,Number(a.noticeWidth)||100));
            const select = () => h(SelectControl,{label:'Select a NoticeCraft notice',value:String(a.noticeId),options:data.choices,onChange:value=>props.setAttributes({noticeId:Number(value)})});
            return h('div',useBlockProps(),
                h(InspectorControls,null,
                    h(PanelBody,{title:'Notice settings',initialOpen:true},select(),h('p',null,'Manual placement takes priority over automatic placement on the same page for an eligible notice. To display multiple notices, create a new notice or duplicate an existing one and activate it.')),
                    h(PanelBody,{title:'Layout',initialOpen:true},
                        h(RangeControl,{label:'Width (%)',min:10,max:100,value:width,onChange:value=>props.setAttributes({noticeWidth:value||100})}),
                        h(SelectControl,{label:'Alignment',value:a.noticeAlignment,options:[{label:'Left',value:'left'},{label:'Center',value:'center'},{label:'Right',value:'right'}],onChange:value=>props.setAttributes({noticeAlignment:value})}))),
                item ? h('div',{className:'noticecraft-block-layout',style:{display:'flex',justifyContent:positions[a.noticeAlignment]||'center','--noticecraft-block-width':width+'%'}},h(Preview,{item})) : h('div',null,select(),h('p',null,a.noticeId?'Saved notice unavailable. Select another notice.':'Select a saved notice to preview its design.')),
                h('p',{className:'noticecraft-block-hint'},'Preview only. Published visibility follows the saved notice display rules.'));
        },save:function(){return null;}
    });
})(window.wp);
