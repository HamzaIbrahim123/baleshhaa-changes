const words=['قمر','مفتاح','جسر','رادار','بحر','ملف','قطار','ساعة','ظل','طائرة','ذهب','رسالة','نجم','مدينة','سر','باب','خريطة','جبل','عميل','نهر','شمس','كتاب','عين','صندوق','وردة'];
const colors:Record<number,string>={1:'red',3:'blue',6:'blue',8:'red',11:'red',12:'assassin',14:'blue',17:'blue',21:'red'};
export default function CodeNamesHeroArt(){
 return <div className="cn-promo-art" aria-hidden="true" dir="ltr">
  <div className="cn-promo-orbit cn-promo-orbit-a"/><div className="cn-promo-orbit cn-promo-orbit-b"/>
  <div className="cn-promo-agent cn-promo-agent-red"><img src="/art/codenames/red.svg" alt=""/><b>RED / 09</b></div>
  <div className="cn-promo-agent cn-promo-agent-blue"><img src="/art/codenames/blue.svg" alt=""/><b>BLUE / 08</b></div>
  <div className="cn-promo-board"><div className="cn-promo-header"><span>CLASSIFIED</span><i/><span>25 / 25</span></div><div className="cn-promo-grid">{words.map((w,i)=><div className={'cn-promo-tile cn-promo-tile-'+(colors[i]||'paper')} key={w} style={{animationDelay:(i%5)*.14+'s'}}><span dir="rtl">{w}</span></div>)}</div><div className="cn-promo-board-footer">CODE NAMES <span>01</span></div></div>
  <div className="cn-promo-clue" dir="rtl"><small>التلميح السري</small><strong>فضاء <b dir="ltr">3</b></strong></div>
  <span className="cn-promo-stamp">TOP SECRET</span>
 </div>
}
