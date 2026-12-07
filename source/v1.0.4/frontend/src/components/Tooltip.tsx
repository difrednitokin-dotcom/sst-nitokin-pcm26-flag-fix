import React from 'react';
import { createPortal } from 'react-dom';
export class Tooltip extends React.Component<any,any> {
  state = {visible:false,x:0,y:0,side:'top'};
  el: HTMLSpanElement|null=null;
  show=()=>{if(!this.el||!this.props.text)return;const r=this.el.getBoundingClientRect();let side=this.props.preferredSide||'top';if(r.top<44)side='bottom';else if(innerHeight-r.bottom<44)side='top';this.setState({visible:true,x:Math.max(120,Math.min(innerWidth-120,r.left+r.width/2)),y:side==='top'?r.top-6:r.bottom+6,side});};
  hide=()=>this.setState({visible:false});
  render(){const {children,text,className='inline-flex'}=this.props;const {visible,x,y,side}=this.state;return <span ref={el=>this.el=el} onMouseEnter={this.show} onMouseLeave={this.hide} onFocus={this.show} onBlur={this.hide} className={className}>{children}{visible&&createPortal(<div role="tooltip" style={{left:x,top:y,transform:side==='top'?'translate(-50%, -100%)':'translate(-50%, 0)'}} className="pointer-events-none fixed z-50 max-w-[230px] px-2.5 py-1.5 rounded-lg border border-slate-700/70 dark:border-[#F2CB05]/35 bg-slate-900/95 dark:bg-[#09101E]/95 text-slate-100 text-[11px] font-medium leading-snug shadow-lg backdrop-blur-sm text-center">{text}</div>,document.body)}</span>}
}
