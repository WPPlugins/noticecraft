<?php
if (!defined('ABSPATH')) exit;
final class NOTICECRAFT_Templates {
    public static function types() {return array('bar'=>'Announcement Bar','ticker'=>'Scrolling Ticker','floating'=>'Floating Notice');}
    public static function all($type) {
        if (!isset(self::types()[$type])) return array();
        $names=array('Classic','Midnight','Gradient','Outline','Editorial','Soft Pastel','Neon','Minimal','Glass','Bold','Festival','Luxury','Ribbon','Split','Pill','Retro','Modern','Contrast','Aurora','Mono','Sunset','Ocean','Forest','Candy','Elegant','Dark Mode','Spotlight','Confetti','Compact','Signature');
        $palettes=array(array('#4935b9','#ffffff','#f6c85f'),array('#101827','#ffffff','#f59e0b'),array('#7258eb','#ffffff','#d8ff70'),array('#ffffff','#24304a','#6255d8'),array('#f4eee7','#30291e','#d77c3e'),array('#e6f4ff','#193954','#3184e6'),array('#111827','#8affd3','#8affd3'),array('#fafafa','#252525','#e94e77'),array('#354b6c','#ffffff','#7ce2ff'),array('#fa3158','#ffffff','#101827'),array('#ffcc33','#33224c','#ff6393'),array('#231d31','#f8e8c9','#d9b47e'),array('#0c7e86','#ffffff','#ffdf70'),array('#eef1ff','#302c68','#7459e6'),array('#0f172a','#ffffff','#38bdf8'));
        $out=array();
        foreach($names as $i=>$name) {
            $p=$palettes[$i%count($palettes)];
            $out[]=array('id'=>$type.'-'.($i+1),'name'=>$name,'category'=>array('Essentials','Promotions','Modern','Editorial','Seasonal')[$i%5], 'type'=>$type,'background'=>$p[0],'text'=>$p[1],'accent'=>$p[2], 'layout'=>$i%6,'shape'=>$i%4,'font'=>$i%3,'border'=>$i%5===3,'shadow'=>$i%4===2,'pattern'=>$i%7===0,'index'=>$i);
        }
        return $out;
    }
    public static function find($type,$id) {foreach(self::all($type) as $t) if($t['id']===$id)return $t;return null;}
    public static function defaults($type) {return array('ticker_items'=>'','icon'=>'none','font_weight'=>'default','button_radius'=>'default','message'=>$type==='ticker'?'Free shipping on orders over $50|New arrivals just landed|Discover our latest offers':($type==='floating'?'A special offer just for you!':'Enjoy 20% off your first order'), 'label'=>$type==='ticker'?'LATEST':($type==='floating'?'SPECIAL OFFER':'LIMITED TIME'), 'button'=>'Shop now','url'=>'','show_label'=>1,'show_button'=>1,'dismissible'=>1,'position'=>$type==='floating'?'bottom-right':'top','speed'=>22,'animation'=>'continuous','message_align'=>'center','pause_hover'=>0,'separator'=>'star','width'=>340,'font_size'=>15,'padding'=>14,'radius'=>12,'logo'=>'','start'=>'','end'=>'','devices'=>'all','sticky'=>0,'offset_x'=>20,'offset_y'=>20,'dismiss_duration'=>'session','priority'=>0,'target'=>'all','include_ids'=>'','exclude_ids'=>'');}
}
