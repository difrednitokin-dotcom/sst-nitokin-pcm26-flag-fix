import React from 'react';
import { render } from 'react-dom';
import { ActionControls } from './components/ActionControls';
import { DiagnosticsPanel,FooterBar,TipsPanel } from './components/DiagnosticsAndFooter';
import { FlagComparison } from './components/FlagComparison';
import { GameInfoBlock } from './components/GameInfoBlock';
import { TitleBar } from './components/TitleBar';
import { TRANSLATIONS, detectInitialLanguage } from './core/i18n';
const empty={found:false,environment:'windows',gamePath:'',distribution:'unknown',detectionSource:'none',exeVerified:false,gameVersion:null,buildId:null,gameRunning:false,compatibility:'needs_folder',compatibilityTone:'yellow',compatibilityReasonCode:'no_folder',patchState:'needs_folder',patchTone:'yellow',targetRelativePath:null,originalSha256:null,currentSha256:null,backupSha256:null,canInstall:false,canUninstall:false,diagnostics:[]};
const token=location.pathname.split('/')[1];
async function api(name:string, data:any={}){const res=await fetch('/'+token+'/api/'+name,{method:'POST',headers:{'Content-Type':'application/json','X-FlagFix-Session':token},body:JSON.stringify(data)});if(!res.ok)throw Error('HTTP '+res.status);return res.json();}
class App extends React.Component<any,any>{
 state:any={theme:'dark',language:detectInitialLanguage(),windowOffset:{x:0,y:0},isMinimized:false,isClosed:false,tipsOpen:false,diagnosticsOpen:false,inspection:empty,pathInput:'',isScanning:false,isBusy:false,banner:null,coverFailed:false};
 componentDidMount(){this.observer=new ResizeObserver(()=>this.fit());const el=document.querySelector('[data-testid="app-window"]');if(el)this.observer.observe(el);window.addEventListener('resize',this.fit);api('settings').then(s=>{this.setState({theme:s.theme==='light'?'light':'dark',language:s.language==='ru'||s.language==='en'?s.language:detectInitialLanguage(),pathInput:s.path||''},()=>this.scan(s.path||''));}).catch(e=>this.fail(e)); this.heartbeat=setInterval(()=>{api('heartbeat').catch(()=>{});this.fit()},3000);}
 heartbeat:any; observer:any; fitTimer:any;
 fit=()=>{clearTimeout(this.fitTimer);this.fitTimer=setTimeout(()=>{const el=document.querySelector('[data-testid="app-window"]');if(el){const height=Math.ceil(el.getBoundingClientRect().height);api('fit',{width:520,height}).catch(()=>{})}},120)};
 componentWillUnmount(){clearInterval(this.heartbeat);clearTimeout(this.fitTimer);this.observer?.disconnect();window.removeEventListener("resize",this.fit)}
 componentDidUpdate(){document.documentElement.classList.toggle('dark',this.state.theme==='dark');document.documentElement.lang=this.state.language;}
 save=()=>api('save',{theme:this.state.theme,language:this.state.language,path:this.state.inspection.gamePath}).catch(()=>{});
 fail=(e:any)=>this.setState({banner:{kind:'error',text:String(e.message||e)},isBusy:false,isScanning:false});
 scan=async(path='')=>{if(this.state.isBusy||this.state.isScanning)return;this.setState({isScanning:true,banner:null});try{const i=await api('scan',{path});this.setState({inspection:i,pathInput:i.gamePath||path,isScanning:false},this.save)}catch(e){this.fail(e)}};
 inspect=async(path:string)=>{if(this.state.isBusy||this.state.isScanning||!path.trim())return;this.setState({isScanning:true,banner:null});try{const i=await api('inspect',{path});this.setState({inspection:i,pathInput:i.gamePath||path,isScanning:false},this.save)}catch(e){this.fail(e)}};
 browse=async()=>{if(this.state.isBusy||this.state.isScanning)return;this.setState({isScanning:true});try{const result=await api('browse',{path:this.state.pathInput});this.setState({isScanning:false},()=>{if(result.path)this.inspect(result.path)})}catch(e){this.fail(e)}};
 patch=async(action:string)=>{if(this.state.isBusy||this.state.isScanning)return;if(this.state.pathInput.trim()!==this.state.inspection.gamePath){this.inspect(this.state.pathInput);return;}const lang=this.state.language;const t=TRANSLATIONS[lang];this.setState({isBusy:true,banner:null});try{let r=await api(action,{path:this.state.inspection.gamePath});if(!r.ok&&r.needsDecoder&&action==='install'&&confirm(lang==='ru'?'Oodle не найден. Скачать проверенный декодер 2.9.10? SHA-256 будет проверен.':'Oodle missing. Download verified decoder 2.9.10? SHA-256 will be checked.'))r=await api('install-online',{path:this.state.inspection.gamePath});this.setState({inspection:r.inspection||this.state.inspection,isBusy:false,banner:{kind:r.ok?'success':'error',text:r.ok?(action==='remove'?t.toastUninstallSuccess:(lang==='ru'?'Патч установлен. Проверьте флаг в игре.':'Patch installed. Check the flag in game.')):r.message+(r.report?' • '+r.report:'')}})}catch(e){this.fail(e)}};
 minimize=()=>api('minimize').catch(e=>this.fail(e));
 close=()=>{if(this.state.isBusy||this.state.isScanning)return;api('close').catch(e=>this.fail(e))};
 drag=(e:any)=>{if(e.button!==0)return;api('drag').catch(()=>{})};
 render(){const {theme,language,windowOffset,isMinimized,isClosed,tipsOpen,diagnosticsOpen,inspection,pathInput,isScanning,isBusy,banner,coverFailed}=this.state;
 const t={...TRANSLATIONS[language],compatCompatible:inspection.patchState==='installed'?(language==='ru'?'Совместима':'Compatible'):TRANSLATIONS[language].compatCompatible};const setTheme=(theme:string)=>this.setState({theme},this.save);const setLanguage=(language:string)=>this.setState({language},this.save);const setTipsOpen=(tipsOpen:boolean)=>this.setState({tipsOpen});const setDiagnosticsOpen=(diagnosticsOpen:boolean)=>this.setState({diagnosticsOpen});const setCoverFailed=(coverFailed:boolean)=>this.setState({coverFailed});const setIsClosed=(isClosed:boolean)=>this.setState({isClosed});const setBanner=(banner:any)=>this.setState({banner});const setPathInput=(pathInput:string)=>{if(!isBusy&&!isScanning)this.setState({pathInput})};const handleDragStart=this.drag;const runServerScan=this.scan;const handleInspectServerPath=this.inspect;const handleBrowseFolder=this.browse;const handleInstall=()=>this.patch('install');const handleUninstall=()=>this.patch('remove');let footerTone='yellow',footerText=t.statusSpecifyFolder;if(isBusy){footerText=language==='ru'?'Проверка игровых ресурсов…':'Checking game resources…'}else if(isScanning){footerText=t.statusScanning}else if(inspection.compatibility==='game_running'){footerText=t.statusGameRunning}else if(inspection.compatibility==='incompatible'){footerTone='red';footerText=t.statusIncompatible}else if(inspection.patchState==='installed'){footerTone='green';footerText=t.statusPatched}else if(inspection.compatibility==='compatible'){footerText=language==='ru'?'Готов к проверке ресурсов':'Ready to verify assets';}
  return (
    <main className="min-h-screen w-full flex items-start justify-center bg-[radial-gradient(circle_at_75%_18%,rgba(242,203,5,0.16),transparent_42%),radial-gradient(circle_at_22%_82%,rgba(45,212,191,0.12),transparent_45%),linear-gradient(160deg,#EDF1F7_0%,#E2E8F2_100%)] dark:bg-[radial-gradient(circle_at_75%_18%,rgba(242,203,5,0.13),transparent_40%),radial-gradient(circle_at_22%_82%,rgba(45,212,191,0.10),transparent_45%),linear-gradient(160deg,#070B14_0%,#0B1222_100%)] text-slate-900 dark:text-slate-100 transition-colors duration-150 overflow-hidden">
      {isClosed ? (
        <div className="w-full max-w-[360px] rounded-xl border border-slate-300 dark:border-white/12 bg-white dark:bg-[#0D1424] p-5 text-center shadow-xl space-y-3">
          <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            {t.windowClosedTitle}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            {t.windowClosedHint}
          </p>
          <button
            type="button"
            onClick={() => setIsClosed(false)}
            className="h-8 px-4 rounded-lg bg-[#F2CB05] hover:bg-[#FFD91A] text-[#0B101B] text-[12px] font-bold transition-colors cursor-pointer"
          >
            {t.reopenWindow}
          </button>
        </div>
      ) : (
        <div
          data-testid="app-window"
          style={{
            transform: `translate3d(${windowOffset.x}px, ${windowOffset.y}px, 0)`,
          }}
          className="relative w-full max-w-[520px] rounded-2xl liquid-glass-shell overflow-hidden flex flex-col"
        >
          {/* Ambient PCM 26 color refraction layer so Liquid Glass blocks refract subtle yellow/mint/cobalt depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_85%_18%,rgba(242,203,5,0.22),transparent_46%),radial-gradient(circle_at_15%_72%,rgba(45,212,191,0.14),transparent_48%),radial-gradient(circle_at_78%_88%,rgba(29,78,216,0.16),transparent_48%)]"
          />

          {/* PCM 26 Cover Art Backdrop layered behind upper-right hero area */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-10 h-[230px] overflow-hidden z-0"
          >
            <div className="absolute right-0 top-0 w-[70%] h-full overflow-hidden">
              {!coverFailed ? (
                <img
                  src="assets/aistudio/y66KE_cWraIhBCom0AdFUA_6f0a69fb.jpeg"
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setCoverFailed(true)}
                  className="w-full h-full object-cover object-[56%_56%] scale-105 opacity-92 dark:opacity-88"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#F2CB05]/40 via-[#2DD4BF]/25 to-[#0E2464]/60" />
              )}
              {/* Smooth blend into window canvas on left, top, and bottom */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#F5F7FB] via-[#F5F7FB]/45 to-transparent dark:from-[#0C1220] dark:via-[#0C1220]/45 dark:to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#F5F7FB] via-[#F5F7FB]/20 to-transparent dark:from-[#0C1220] dark:via-[#0C1220]/25 dark:to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#F5F7FB]/25 via-transparent to-transparent dark:from-[#0C1220]/30 dark:via-transparent dark:to-transparent" />
            </div>
          </div>

          <TitleBar
            t={t}
            theme={theme}
            language={language}
            isMinimized={isMinimized}
            onToggleTheme={setTheme}
            onToggleLanguage={() => setLanguage(language === 'ru' ? 'en' : 'ru')}
            onToggleMinimize={this.minimize}
            onClose={this.close}
            onDragStart={handleDragStart}
          />

          {!isMinimized && (
            <>
              <div className="relative z-10 px-3.5 py-3 space-y-2.5">
                <GameInfoBlock
                  t={t}
                  inspection={inspection}
                  pathInput={pathInput}
                  isScanning={isScanning}
                  onPathInputChange={setPathInput}
                  onPathCommit={() => void handleInspectServerPath(pathInput)}
                  onBrowseClick={() => void handleBrowseFolder()}
                  onRescanClick={() => void runServerScan(pathInput.trim() || undefined)}
                />

                <FlagComparison t={t} isPatched={inspection.patchState === 'installed'} />

                <ActionControls
                  t={t}
                  inspection={inspection}
                  isBusy={isBusy || isScanning || pathInput.trim() !== inspection.gamePath}
                  banner={banner}
                  onDismissBanner={() => setBanner(null)}
                  onInstall={() => void handleInstall()}
                  onUninstall={() => void handleUninstall()}
                />
              </div>

              {tipsOpen && <TipsPanel t={t} />}

              {diagnosticsOpen && (
                <DiagnosticsPanel t={t} inspection={inspection} />
              )}

              <FooterBar
                t={t}
                statusTone={footerTone}
                statusText={footerText}
                tipsOpen={tipsOpen}
                diagnosticsOpen={diagnosticsOpen}
                onToggleTips={() => {
                  setTipsOpen(!tipsOpen);
                  setDiagnosticsOpen(false);
                }}
                onToggleDiagnostics={() => {
                  setDiagnosticsOpen(!diagnosticsOpen);
                  setTipsOpen(false);
                }}
              />
            </>
          )}
        </div>
      )}
    </main>
  );
}
}
render(<App/>, document.getElementById("root"));

document.addEventListener("click",function(e:any){var a=e.target?.closest&&e.target.closest('a[target="_blank"]');if(!a)return;e.preventDefault();var token=location.pathname.split('/')[1];fetch('/'+token+'/api/open-link',{method:'POST',headers:{'Content-Type':'application/json','X-FlagFix-Session':token},body:JSON.stringify({path:a.href})}).catch(function(){});});
