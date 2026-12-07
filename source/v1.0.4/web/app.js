(function(){'use strict';window.React.Fragment=window.React.Fragment||function(p){return p.children};const m={"App":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = __importDefault(require("react"));
const react_dom_1 = require("react-dom");
const ActionControls_1 = require("./components/ActionControls");
const DiagnosticsAndFooter_1 = require("./components/DiagnosticsAndFooter");
const FlagComparison_1 = require("./components/FlagComparison");
const GameInfoBlock_1 = require("./components/GameInfoBlock");
const TitleBar_1 = require("./components/TitleBar");
const i18n_1 = require("./core/i18n");
const empty = { found: false, environment: 'windows', gamePath: '', distribution: 'unknown', detectionSource: 'none', exeVerified: false, gameVersion: null, buildId: null, gameRunning: false, compatibility: 'needs_folder', compatibilityTone: 'yellow', compatibilityReasonCode: 'no_folder', patchState: 'needs_folder', patchTone: 'yellow', targetRelativePath: null, originalSha256: null, currentSha256: null, backupSha256: null, canInstall: false, canUninstall: false, diagnostics: [] };
const token = location.pathname.split('/')[1];
async function api(name, data = {}) { const res = await fetch('/' + token + '/api/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-FlagFix-Session': token }, body: JSON.stringify(data) }); if (!res.ok)
    throw Error('HTTP ' + res.status); return res.json(); }
class App extends react_1.default.Component {
    constructor() {
        super(...arguments);
        this.state = { theme: 'dark', language: (0, i18n_1.detectInitialLanguage)(), windowOffset: { x: 0, y: 0 }, isMinimized: false, isClosed: false, tipsOpen: false, diagnosticsOpen: false, inspection: empty, pathInput: '', isScanning: false, isBusy: false, banner: null, coverFailed: false };
        this.fit = () => { clearTimeout(this.fitTimer); this.fitTimer = setTimeout(() => { const el = document.querySelector('[data-testid="app-window"]'); if (el) {
            const height = Math.ceil(el.getBoundingClientRect().height);
            api('fit', { width: 520, height }).catch(() => { });
        } }, 120); };
        this.save = () => api('save', { theme: this.state.theme, language: this.state.language, path: this.state.inspection.gamePath }).catch(() => { });
        this.fail = (e) => this.setState({ banner: { kind: 'error', text: String(e.message || e) }, isBusy: false, isScanning: false });
        this.scan = async (path = '') => { if (this.state.isBusy || this.state.isScanning)
            return; this.setState({ isScanning: true, banner: null }); try {
            const i = await api('scan', { path });
            this.setState({ inspection: i, pathInput: i.gamePath || path, isScanning: false }, this.save);
        }
        catch (e) {
            this.fail(e);
        } };
        this.inspect = async (path) => { if (this.state.isBusy || this.state.isScanning || !path.trim())
            return; this.setState({ isScanning: true, banner: null }); try {
            const i = await api('inspect', { path });
            this.setState({ inspection: i, pathInput: i.gamePath || path, isScanning: false }, this.save);
        }
        catch (e) {
            this.fail(e);
        } };
        this.browse = async () => { if (this.state.isBusy || this.state.isScanning)
            return; this.setState({ isScanning: true }); try {
            const result = await api('browse', { path: this.state.pathInput });
            this.setState({ isScanning: false }, () => { if (result.path)
                this.inspect(result.path); });
        }
        catch (e) {
            this.fail(e);
        } };
        this.patch = async (action) => { if (this.state.isBusy || this.state.isScanning)
            return; if (this.state.pathInput.trim() !== this.state.inspection.gamePath) {
            this.inspect(this.state.pathInput);
            return;
        } const lang = this.state.language; const t = i18n_1.TRANSLATIONS[lang]; this.setState({ isBusy: true, banner: null }); try {
            let r = await api(action, { path: this.state.inspection.gamePath });
            if (!r.ok && r.needsDecoder && action === 'install' && confirm(lang === 'ru' ? 'Oodle не найден. Скачать проверенный декодер 2.9.10? SHA-256 будет проверен.' : 'Oodle missing. Download verified decoder 2.9.10? SHA-256 will be checked.'))
                r = await api('install-online', { path: this.state.inspection.gamePath });
            this.setState({ inspection: r.inspection || this.state.inspection, isBusy: false, banner: { kind: r.ok ? 'success' : 'error', text: r.ok ? (action === 'remove' ? t.toastUninstallSuccess : (lang === 'ru' ? 'Патч установлен. Проверьте флаг в игре.' : 'Patch installed. Check the flag in game.')) : r.message + (r.report ? ' • ' + r.report : '') } });
        }
        catch (e) {
            this.fail(e);
        } };
        this.minimize = () => api('minimize').catch(e => this.fail(e));
        this.close = () => { if (this.state.isBusy || this.state.isScanning)
            return; api('close').catch(e => this.fail(e)); };
        this.drag = (e) => { if (e.button !== 0)
            return; api('drag').catch(() => { }); };
    }
    componentDidMount() { this.observer = new ResizeObserver(() => this.fit()); const el = document.querySelector('[data-testid="app-window"]'); if (el)
        this.observer.observe(el); window.addEventListener('resize', this.fit); api('settings').then(s => { this.setState({ theme: s.theme === 'light' ? 'light' : 'dark', language: s.language === 'ru' || s.language === 'en' ? s.language : (0, i18n_1.detectInitialLanguage)(), pathInput: s.path || '' }, () => this.scan(s.path || '')); }).catch(e => this.fail(e)); this.heartbeat = setInterval(() => { api('heartbeat').catch(() => { }); this.fit(); }, 3000); }
    componentWillUnmount() { var _a; clearInterval(this.heartbeat); clearTimeout(this.fitTimer); (_a = this.observer) === null || _a === void 0 ? void 0 : _a.disconnect(); window.removeEventListener("resize", this.fit); }
    componentDidUpdate() { document.documentElement.classList.toggle('dark', this.state.theme === 'dark'); document.documentElement.lang = this.state.language; }
    render() {
        const { theme, language, windowOffset, isMinimized, isClosed, tipsOpen, diagnosticsOpen, inspection, pathInput, isScanning, isBusy, banner, coverFailed } = this.state;
        const t = { ...i18n_1.TRANSLATIONS[language], compatCompatible: inspection.patchState === 'installed' ? (language === 'ru' ? 'Совместима' : 'Compatible') : i18n_1.TRANSLATIONS[language].compatCompatible };
        const setTheme = (theme) => this.setState({ theme }, this.save);
        const setLanguage = (language) => this.setState({ language }, this.save);
        const setTipsOpen = (tipsOpen) => this.setState({ tipsOpen });
        const setDiagnosticsOpen = (diagnosticsOpen) => this.setState({ diagnosticsOpen });
        const setCoverFailed = (coverFailed) => this.setState({ coverFailed });
        const setIsClosed = (isClosed) => this.setState({ isClosed });
        const setBanner = (banner) => this.setState({ banner });
        const setPathInput = (pathInput) => { if (!isBusy && !isScanning)
            this.setState({ pathInput }); };
        const handleDragStart = this.drag;
        const runServerScan = this.scan;
        const handleInspectServerPath = this.inspect;
        const handleBrowseFolder = this.browse;
        const handleInstall = () => this.patch('install');
        const handleUninstall = () => this.patch('remove');
        let footerTone = 'yellow', footerText = t.statusSpecifyFolder;
        if (isBusy) {
            footerText = language === 'ru' ? 'Проверка игровых ресурсов…' : 'Checking game resources…';
        }
        else if (isScanning) {
            footerText = t.statusScanning;
        }
        else if (inspection.compatibility === 'game_running') {
            footerText = t.statusGameRunning;
        }
        else if (inspection.compatibility === 'incompatible') {
            footerTone = 'red';
            footerText = t.statusIncompatible;
        }
        else if (inspection.patchState === 'installed') {
            footerTone = 'green';
            footerText = t.statusPatched;
        }
        else if (inspection.compatibility === 'compatible') {
            footerText = language === 'ru' ? 'Готов к проверке ресурсов' : 'Ready to verify assets';
        }
        return (react_1.default.createElement("main", { className: "min-h-screen w-full flex items-start justify-center bg-[radial-gradient(circle_at_75%_18%,rgba(242,203,5,0.16),transparent_42%),radial-gradient(circle_at_22%_82%,rgba(45,212,191,0.12),transparent_45%),linear-gradient(160deg,#EDF1F7_0%,#E2E8F2_100%)] dark:bg-[radial-gradient(circle_at_75%_18%,rgba(242,203,5,0.13),transparent_40%),radial-gradient(circle_at_22%_82%,rgba(45,212,191,0.10),transparent_45%),linear-gradient(160deg,#070B14_0%,#0B1222_100%)] text-slate-900 dark:text-slate-100 transition-colors duration-150 overflow-hidden" }, isClosed ? (react_1.default.createElement("div", { className: "w-full max-w-[360px] rounded-xl border border-slate-300 dark:border-white/12 bg-white dark:bg-[#0D1424] p-5 text-center shadow-xl space-y-3" },
            react_1.default.createElement("div", { className: "text-[13px] font-semibold text-slate-900 dark:text-slate-100" }, t.windowClosedTitle),
            react_1.default.createElement("p", { className: "text-[12px] text-slate-500 dark:text-slate-400" }, t.windowClosedHint),
            react_1.default.createElement("button", { type: "button", onClick: () => setIsClosed(false), className: "h-8 px-4 rounded-lg bg-[#F2CB05] hover:bg-[#FFD91A] text-[#0B101B] text-[12px] font-bold transition-colors cursor-pointer" }, t.reopenWindow))) : (react_1.default.createElement("div", { "data-testid": "app-window", style: {
                transform: `translate3d(${windowOffset.x}px, ${windowOffset.y}px, 0)`,
            }, className: "relative w-full max-w-[520px] rounded-2xl liquid-glass-shell overflow-hidden flex flex-col" },
            react_1.default.createElement("div", { "aria-hidden": "true", className: "pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_85%_18%,rgba(242,203,5,0.22),transparent_46%),radial-gradient(circle_at_15%_72%,rgba(45,212,191,0.14),transparent_48%),radial-gradient(circle_at_78%_88%,rgba(29,78,216,0.16),transparent_48%)]" }),
            react_1.default.createElement("div", { "aria-hidden": "true", className: "pointer-events-none absolute inset-x-0 top-10 h-[230px] overflow-hidden z-0" },
                react_1.default.createElement("div", { className: "absolute right-0 top-0 w-[70%] h-full overflow-hidden" },
                    !coverFailed ? (react_1.default.createElement("img", { src: "assets/aistudio/y66KE_cWraIhBCom0AdFUA_6f0a69fb.jpeg", alt: "", referrerPolicy: "no-referrer", onError: () => setCoverFailed(true), className: "w-full h-full object-cover object-[56%_56%] scale-105 opacity-92 dark:opacity-88" })) : (react_1.default.createElement("div", { className: "w-full h-full bg-gradient-to-br from-[#F2CB05]/40 via-[#2DD4BF]/25 to-[#0E2464]/60" })),
                    react_1.default.createElement("div", { className: "absolute inset-0 bg-gradient-to-r from-[#F5F7FB] via-[#F5F7FB]/45 to-transparent dark:from-[#0C1220] dark:via-[#0C1220]/45 dark:to-transparent" }),
                    react_1.default.createElement("div", { className: "absolute inset-0 bg-gradient-to-t from-[#F5F7FB] via-[#F5F7FB]/20 to-transparent dark:from-[#0C1220] dark:via-[#0C1220]/25 dark:to-transparent" }),
                    react_1.default.createElement("div", { className: "absolute inset-0 bg-gradient-to-b from-[#F5F7FB]/25 via-transparent to-transparent dark:from-[#0C1220]/30 dark:via-transparent dark:to-transparent" }))),
            react_1.default.createElement(TitleBar_1.TitleBar, { t: t, theme: theme, language: language, isMinimized: isMinimized, onToggleTheme: setTheme, onToggleLanguage: () => setLanguage(language === 'ru' ? 'en' : 'ru'), onToggleMinimize: this.minimize, onClose: this.close, onDragStart: handleDragStart }),
            !isMinimized && (react_1.default.createElement(react_1.default.Fragment, null,
                react_1.default.createElement("div", { className: "relative z-10 px-3.5 py-3 space-y-2.5" },
                    react_1.default.createElement(GameInfoBlock_1.GameInfoBlock, { t: t, inspection: inspection, pathInput: pathInput, isScanning: isScanning, onPathInputChange: setPathInput, onPathCommit: () => void handleInspectServerPath(pathInput), onBrowseClick: () => void handleBrowseFolder(), onRescanClick: () => void runServerScan(pathInput.trim() || undefined) }),
                    react_1.default.createElement(FlagComparison_1.FlagComparison, { t: t, isPatched: inspection.patchState === 'installed' }),
                    react_1.default.createElement(ActionControls_1.ActionControls, { t: t, inspection: inspection, isBusy: isBusy || isScanning || pathInput.trim() !== inspection.gamePath, banner: banner, onDismissBanner: () => setBanner(null), onInstall: () => void handleInstall(), onUninstall: () => void handleUninstall() })),
                tipsOpen && react_1.default.createElement(DiagnosticsAndFooter_1.TipsPanel, { t: t }),
                diagnosticsOpen && (react_1.default.createElement(DiagnosticsAndFooter_1.DiagnosticsPanel, { t: t, inspection: inspection })),
                react_1.default.createElement(DiagnosticsAndFooter_1.FooterBar, { t: t, statusTone: footerTone, statusText: footerText, tipsOpen: tipsOpen, diagnosticsOpen: diagnosticsOpen, onToggleTips: () => {
                        setTipsOpen(!tipsOpen);
                        setDiagnosticsOpen(false);
                    }, onToggleDiagnostics: () => {
                        setDiagnosticsOpen(!diagnosticsOpen);
                        setTipsOpen(false);
                    } })))))));
    }
}
(0, react_dom_1.render)(react_1.default.createElement(App, null), document.getElementById("root"));

},"components/ActionControls":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCompatibilityReasonText = getCompatibilityReasonText;
exports.ActionControls = ActionControls;
const react_1 = __importDefault(require("react"));
const lucide_react_1 = require("lucide-react");
const Tooltip_1 = require("./Tooltip");
function getCompatibilityReasonText(t, inspection) {
    switch (inspection.compatibilityReasonCode) {
        case 'missing_exe':
            return t.reasonMissingExe;
        case 'invalid_pe':
            return t.reasonInvalidPe;
        case 'game_running':
            return t.reasonGameRunning;
        case 'missing_patch_resource':
            return t.reasonMissingPatchResource;
        case 'hash_mismatch':
            return t.reasonHashMismatch;
        case 'corrupt_backup':
            return t.reasonCorruptBackup;
        default:
            return null;
    }
}
function ActionControls({ t, inspection, isBusy, banner, onDismissBanner, onInstall, onUninstall, }) {
    const blockReason = getCompatibilityReasonText(t, inspection);
    return (react_1.default.createElement("section", { className: "space-y-1.5" },
        banner && (react_1.default.createElement("div", { role: "status", className: `flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-[11px] font-medium ${banner.kind === 'success'
                ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/12 text-emerald-700 dark:text-[#5EEAD4]'
                : 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300'}` },
            react_1.default.createElement("div", { className: "flex items-center gap-1.5 min-w-0" },
                banner.kind === 'success' ? (react_1.default.createElement(lucide_react_1.CheckCircle2, { className: "w-3.5 h-3.5 shrink-0" })) : (react_1.default.createElement(lucide_react_1.ShieldAlert, { className: "w-3.5 h-3.5 shrink-0" })),
                react_1.default.createElement("span", { className: "truncate", title: banner.text }, banner.text)),
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.closeWindow },
                react_1.default.createElement("button", { type: "button", onClick: onDismissBanner, "aria-label": t.closeWindow, className: "opacity-70 hover:opacity-100 cursor-pointer shrink-0" },
                    react_1.default.createElement(lucide_react_1.X, { className: "w-3.5 h-3.5" }))))),
        react_1.default.createElement("div", { className: "flex items-center gap-2" },
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintRestoreButton, className: "flex-1 flex" },
                react_1.default.createElement("button", { type: "button", onClick: onInstall, disabled: !inspection.canInstall || isBusy, className: "w-full h-9 px-4 rounded-lg bg-[#F2CB05] hover:bg-[#FFD91A] disabled:bg-slate-200 dark:disabled:bg-white/10 disabled:text-slate-500 dark:disabled:text-slate-400 text-[#0B101B] text-[12.5px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-xs" }, t.restoreFlag)),
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintRemoveButton, className: "inline-flex shrink-0" },
                react_1.default.createElement("button", { type: "button", onClick: onUninstall, disabled: !inspection.canUninstall || isBusy, className: "h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl liquid-glass-card text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:brightness-105 disabled:opacity-50 transition-all cursor-pointer disabled:cursor-not-allowed shrink-0 whitespace-nowrap" },
                    react_1.default.createElement(lucide_react_1.RotateCcw, { className: "w-3.5 h-3.5" }),
                    react_1.default.createElement("span", null, t.removePatch)))),
        blockReason ? (react_1.default.createElement("p", { className: `text-[10.5px] leading-snug ${inspection.compatibilityTone === 'red'
                ? 'text-red-600 dark:text-red-400'
                : 'text-amber-700 dark:text-[#FACC15]'}` }, blockReason)) : (react_1.default.createElement("p", { className: "text-[10.5px] leading-snug text-slate-500 dark:text-slate-400" }, t.safetyNote))));
}

},"components/DiagnosticsAndFooter":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TipsPanel = TipsPanel;
exports.DiagnosticsPanel = DiagnosticsPanel;
exports.FooterBar = FooterBar;
const react_1 = __importDefault(require("react"));
const lucide_react_1 = require("lucide-react");
const Tooltip_1 = require("./Tooltip");
function getDetectionLabel(t, src) {
    switch (src) {
        case 'steam_library':
            return t.detectSteam;
        case 'windows_registry':
            return t.detectRegistry;
        case 'standard_path':
            return t.detectStandard;
        case 'manual_browse':
            return t.detectManual;
        case 'saved_path':
            return t.detectSaved;
        default:
            return t.detectNone;
    }
}
function TipsPanel({ t }) {
    return (react_1.default.createElement("div", { className: "relative z-10 border-t border-white/40 dark:border-white/10 liquid-glass-chrome px-3.5 py-2.5 text-[10.5px] space-y-1.5" },
        react_1.default.createElement("div", { className: "font-semibold text-slate-800 dark:text-slate-100" }, t.tipsToggle),
        react_1.default.createElement("ul", { className: "space-y-1 text-slate-600 dark:text-slate-300 leading-snug list-disc pl-4" },
            react_1.default.createElement("li", null, t.tipPath),
            react_1.default.createElement("li", null, t.tipCompat),
            react_1.default.createElement("li", null, t.tipSafety),
            react_1.default.createElement("li", null, t.tipRollback))));
}
function DiagnosticsPanel({ t, inspection }) {
    var _a, _b, _c, _d;
    const distLabel = inspection.distribution === 'steam'
        ? t.distSteam
        : inspection.distribution === 'standalone'
            ? t.distStandalone
            : t.distUnknown;
    return (react_1.default.createElement("div", { className: "relative z-10 border-t border-white/40 dark:border-white/10 liquid-glass-chrome px-3.5 py-2.5 text-[10.5px] space-y-2" },
        react_1.default.createElement("div", { className: "grid grid-cols-2 gap-x-4 gap-y-1" },
            react_1.default.createElement("div", { className: "flex justify-between gap-2" },
                react_1.default.createElement("span", { className: "text-slate-500 dark:text-slate-400" },
                    t.diagEnvironment,
                    ":"),
                react_1.default.createElement("span", { className: "font-mono text-slate-800 dark:text-slate-200" }, inspection.environment)),
            react_1.default.createElement("div", { className: "flex justify-between gap-2" },
                react_1.default.createElement("span", { className: "text-slate-500 dark:text-slate-400" },
                    t.diagDistribution,
                    ":"),
                react_1.default.createElement("span", { className: "font-mono text-slate-800 dark:text-slate-200" }, distLabel)),
            react_1.default.createElement("div", { className: "flex justify-between gap-2" },
                react_1.default.createElement("span", { className: "text-slate-500 dark:text-slate-400" },
                    t.diagDetection,
                    ":"),
                react_1.default.createElement("span", { className: "text-slate-800 dark:text-slate-200 truncate" }, getDetectionLabel(t, inspection.detectionSource))),
            react_1.default.createElement("div", { className: "flex justify-between gap-2" },
                react_1.default.createElement("span", { className: "text-slate-500 dark:text-slate-400" },
                    t.diagTargetFile,
                    ":"),
                react_1.default.createElement("span", { className: "font-mono text-slate-800 dark:text-slate-200 truncate" }, (_a = inspection.targetRelativePath) !== null && _a !== void 0 ? _a : '—')),
            react_1.default.createElement("div", { className: "flex justify-between gap-2 col-span-2" },
                react_1.default.createElement("span", { className: "text-slate-500 dark:text-slate-400 shrink-0" },
                    t.diagOriginalSha,
                    ":"),
                react_1.default.createElement("span", { className: "font-mono text-slate-700 dark:text-slate-300 truncate" }, (_b = inspection.originalSha256) !== null && _b !== void 0 ? _b : '—')),
            react_1.default.createElement("div", { className: "flex justify-between gap-2 col-span-2" },
                react_1.default.createElement("span", { className: "text-slate-500 dark:text-slate-400 shrink-0" },
                    t.diagCurrentSha,
                    ":"),
                react_1.default.createElement("span", { className: "font-mono text-slate-700 dark:text-slate-300 truncate" }, (_c = inspection.currentSha256) !== null && _c !== void 0 ? _c : '—')),
            react_1.default.createElement("div", { className: "flex justify-between gap-2 col-span-2" },
                react_1.default.createElement("span", { className: "text-slate-500 dark:text-slate-400 shrink-0" },
                    t.diagBackupSha,
                    ":"),
                react_1.default.createElement("span", { className: "font-mono text-slate-700 dark:text-slate-300 truncate" }, (_d = inspection.backupSha256) !== null && _d !== void 0 ? _d : '—'))),
        inspection.diagnostics.length > 0 && (react_1.default.createElement("div", { className: "pt-1.5 border-t border-slate-200 dark:border-white/10" },
            react_1.default.createElement("div", { className: "text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1" }, t.diagLogTitle),
            react_1.default.createElement("ul", { className: "space-y-0.5 max-h-20 overflow-y-auto font-mono text-[10px] text-slate-600 dark:text-slate-400" }, inspection.diagnostics.map((line, idx) => (react_1.default.createElement("li", { key: `${idx}-${line.slice(0, 12)}`, className: "leading-snug break-all" }, line))))))));
}
function FooterBar({ t, statusTone, statusText, tipsOpen, diagnosticsOpen, onToggleTips, onToggleDiagnostics, }) {
    const dotClass = statusTone === 'green'
        ? 'bg-[#2DD4BF]'
        : statusTone === 'yellow'
            ? 'bg-[#F2CB05]'
            : 'bg-red-500';
    return (react_1.default.createElement("footer", { className: "relative z-10 border-t border-white/40 dark:border-white/10 liquid-glass-chrome text-[11px] shrink-0" },
        react_1.default.createElement("div", { className: "flex items-center justify-between gap-2 h-8 px-3.5 border-b border-slate-200/60 dark:border-white/8" },
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintStatusLine, className: "flex items-center gap-1.5 min-w-0 cursor-default" },
                react_1.default.createElement("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`, "aria-hidden": "true" }),
                react_1.default.createElement("span", { className: "text-slate-600 dark:text-slate-300 truncate" }, statusText)),
            react_1.default.createElement("div", { className: "flex items-center gap-2.5 shrink-0" },
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintTipsButton },
                    react_1.default.createElement("button", { type: "button", onClick: onToggleTips, "aria-expanded": tipsOpen, className: `inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${tipsOpen
                            ? 'text-[#1D4ED8] dark:text-[#4AE3B5] font-medium'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#4AE3B5]'}` },
                        react_1.default.createElement(lucide_react_1.HelpCircle, { className: "w-3 h-3" }),
                        react_1.default.createElement("span", null, t.tipsToggle),
                        tipsOpen ? react_1.default.createElement(lucide_react_1.ChevronUp, { className: "w-3 h-3" }) : react_1.default.createElement(lucide_react_1.ChevronDown, { className: "w-3 h-3" }))),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintDiagnosticsButton },
                    react_1.default.createElement("button", { type: "button", onClick: onToggleDiagnostics, "aria-expanded": diagnosticsOpen, className: `inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${diagnosticsOpen
                            ? 'text-amber-700 dark:text-[#F2CB05] font-medium'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#F2CB05]'}` },
                        react_1.default.createElement(lucide_react_1.Terminal, { className: "w-3 h-3" }),
                        react_1.default.createElement("span", null, t.diagnosticsToggle),
                        diagnosticsOpen ? (react_1.default.createElement(lucide_react_1.ChevronUp, { className: "w-3 h-3" })) : (react_1.default.createElement(lucide_react_1.ChevronDown, { className: "w-3 h-3" })))))),
        react_1.default.createElement("div", { className: "flex items-center justify-between gap-2 h-9 px-3.5" },
            react_1.default.createElement("div", { className: "flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400" },
                react_1.default.createElement("span", null, t.authorLabel),
                react_1.default.createElement("span", { className: "font-semibold text-slate-800 dark:text-slate-100" }, t.authorName)),
            react_1.default.createElement("div", { className: "flex items-center gap-1.5 shrink-0" },
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.authorWebsiteTitle },
                    react_1.default.createElement("a", { href: "https://difrednitokin-dotcom.github.io/nitokin-pcm26/", target: "_blank", rel: "noopener noreferrer", "aria-label": t.authorWebsiteTitle, className: "flex items-center justify-center w-6 h-6 rounded-md border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#131C30] text-slate-600 dark:text-slate-300 hover:text-[#1D4ED8] dark:hover:text-[#F2CB05] hover:border-slate-300 dark:hover:border-[#F2CB05]/40 transition-colors" },
                        react_1.default.createElement(lucide_react_1.Globe, { className: "w-3.5 h-3.5" }))),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.authorTelegramTitle },
                    react_1.default.createElement("a", { href: "https://t.me/nitokin", target: "_blank", rel: "noopener noreferrer", "aria-label": t.authorTelegramTitle, className: "flex items-center justify-center w-6 h-6 rounded-md border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#131C30] text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-[#4AE3B5] hover:border-slate-300 dark:hover:border-[#4AE3B5]/40 transition-colors" },
                        react_1.default.createElement(lucide_react_1.Send, { className: "w-3.5 h-3.5" }))),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.authorGithubTitle },
                    react_1.default.createElement("a", { href: "https://github.com/difrednitokin-dotcom", target: "_blank", rel: "noopener noreferrer", "aria-label": t.authorGithubTitle, className: "flex items-center justify-center w-6 h-6 rounded-md border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#131C30] text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/30 transition-colors" },
                        react_1.default.createElement(lucide_react_1.Github, { className: "w-3.5 h-3.5" })))))));
}

},"components/FlagComparison":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FlagComparison = FlagComparison;
const react_1 = __importDefault(require("react"));
const lucide_react_1 = require("lucide-react");
const Tooltip_1 = require("./Tooltip");
function FlagComparison({ t, isPatched }) {
    return (react_1.default.createElement("section", { className: "rounded-2xl liquid-glass-card px-3.5 py-2 flex items-center justify-between gap-3" },
        react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintFlagArrow, className: "block min-w-0 flex-1 cursor-default" },
            react_1.default.createElement("div", { className: "text-[11.5px] font-semibold text-slate-800 dark:text-slate-100" }, t.flagSectionTitle),
            react_1.default.createElement("div", { className: "text-[10.5px] leading-snug text-slate-500 dark:text-slate-400 mt-0.5" }, t.flagSubSwap)),
        react_1.default.createElement("div", { className: "flex items-center gap-3 shrink-0" },
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintFlagOriginal, className: "flex flex-col items-center gap-0.5 cursor-default" },
                react_1.default.createElement("div", { className: `rounded border border-slate-300 dark:border-white/20 overflow-hidden shadow-xs transition-opacity duration-200 ${isPatched ? 'opacity-60' : 'opacity-100'}` },
                    react_1.default.createElement("svg", { width: "42", height: "28", viewBox: "0 0 42 28", "aria-label": t.flagOriginal, className: "block" },
                        react_1.default.createElement("rect", { width: "42", height: "28", fill: "#FFFFFF" }))),
                react_1.default.createElement("span", { className: "text-[9.5px] text-slate-500 dark:text-slate-400 whitespace-nowrap" }, t.flagOriginal)),
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintFlagArrow, className: "inline-flex cursor-default" },
                react_1.default.createElement(lucide_react_1.ArrowRight, { className: `w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${isPatched
                        ? 'text-[#2DD4BF] translate-x-0.5'
                        : 'text-[#F2CB05]'}`, "aria-hidden": "true" })),
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintFlagRestored, className: "flex flex-col items-center gap-0.5 cursor-default" },
                react_1.default.createElement("div", { className: `rounded border overflow-hidden shadow-xs transition-all duration-200 ${isPatched
                        ? 'border-[#2DD4BF] ring-2 ring-[#2DD4BF]/25'
                        : 'border-slate-300 dark:border-white/20'}` },
                    react_1.default.createElement("svg", { width: "42", height: "28", viewBox: "0 0 42 28", "aria-label": t.flagRestored, className: "block" },
                        react_1.default.createElement("rect", { y: "0", width: "42", height: "9.34", fill: "#FFFFFF" }),
                        react_1.default.createElement("rect", { y: "9.33", width: "42", height: "9.34", fill: "#0039A6" }),
                        react_1.default.createElement("rect", { y: "18.66", width: "42", height: "9.34", fill: "#D52B1E" }))),
                react_1.default.createElement("span", { className: "text-[9.5px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap" }, t.flagRestored)))));
}

},"components/GameInfoBlock":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameInfoBlock = GameInfoBlock;
const react_1 = __importDefault(require("react"));
const lucide_react_1 = require("lucide-react");
const Tooltip_1 = require("./Tooltip");
function getToneDotClass(tone) {
    switch (tone) {
        case 'green':
            return 'bg-[#2DD4BF]';
        case 'yellow':
            return 'bg-[#F2CB05]';
        case 'red':
            return 'bg-red-500';
    }
}
function getToneTextClass(tone) {
    switch (tone) {
        case 'green':
            return 'text-emerald-700 dark:text-[#4AE3B5]';
        case 'yellow':
            return 'text-amber-700 dark:text-[#FACC15]';
        case 'red':
            return 'text-red-600 dark:text-red-400';
    }
}
function GameInfoBlock({ t, inspection, pathInput, isScanning, onPathInputChange, onPathCommit, onBrowseClick, onRescanClick, }) {
    var _a, _b, _c;
    const compatLabel = inspection.compatibility === 'compatible'
        ? t.compatCompatible
        : inspection.compatibility === 'game_running'
            ? t.compatGameRunning
            : inspection.compatibility === 'incompatible'
                ? t.compatIncompatible
                : t.compatNeedsFolder;
    const patchLabel = inspection.patchState === 'installed'
        ? t.patchInstalled
        : inspection.patchState === 'not_installed'
            ? t.patchNotInstalled
            : inspection.patchState === 'incompatible'
                ? t.patchIncompatible
                : t.patchNeedsFolder;
    return (react_1.default.createElement("section", { className: "space-y-2.5" },
        react_1.default.createElement("div", { className: "w-[68%] rounded-2xl liquid-glass-card p-3" },
            react_1.default.createElement("div", { className: "flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-white/10" },
                react_1.default.createElement("div", { className: "flex items-center gap-1.5 min-w-0" },
                    react_1.default.createElement(lucide_react_1.ShieldCheck, { className: "w-4 h-4 text-[#1D4ED8] dark:text-[#F2CB05] shrink-0", "aria-hidden": "true" }),
                    react_1.default.createElement("h1", { className: "text-[13px] font-bold tracking-tight text-slate-900 dark:text-white truncate" }, "Pro Cycling Manager 26")),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintCompatibility },
                    react_1.default.createElement("span", { className: `inline-flex items-center gap-1 text-[10.5px] font-semibold shrink-0 cursor-default ${getToneTextClass(inspection.compatibilityTone)}` },
                        react_1.default.createElement("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${getToneDotClass(inspection.compatibilityTone)}`, "aria-hidden": "true" }),
                        react_1.default.createElement("span", null, compatLabel)))),
            react_1.default.createElement("div", { className: "grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2" },
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintGameVersion, className: "block min-w-0 cursor-default" },
                    react_1.default.createElement("div", { className: "text-[10px] text-slate-500 dark:text-slate-400 truncate" }, t.gameVersion),
                    react_1.default.createElement("div", { className: "text-[11.5px] font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 truncate" },
                        react_1.default.createElement("span", { title: ((_a = inspection.gameVersion) === null || _a === void 0 ? void 0 : _a.endsWith('*')) ? 'Version from folder / Версия из имени папки (не подтверждена)' : undefined }, (_b = inspection.gameVersion) !== null && _b !== void 0 ? _b : '—'))),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintBuildId, className: "block min-w-0 cursor-default" },
                    react_1.default.createElement("div", { className: "text-[10px] text-slate-500 dark:text-slate-400 truncate" }, t.buildId),
                    react_1.default.createElement("div", { className: "text-[11.5px] font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 truncate" }, (_c = inspection.buildId) !== null && _c !== void 0 ? _c : '—')),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintPatchStatus, className: "block min-w-0 cursor-default" },
                    react_1.default.createElement("div", { className: "text-[10px] text-slate-500 dark:text-slate-400 truncate" }, t.patchStatus),
                    react_1.default.createElement("div", { className: `flex items-center gap-1 text-[11px] font-semibold truncate ${getToneTextClass(inspection.patchTone)}` },
                        react_1.default.createElement("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${getToneDotClass(inspection.patchTone)}`, "aria-hidden": "true" }),
                        react_1.default.createElement("span", { className: "truncate" }, patchLabel))),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintCompatibility, className: "block min-w-0 cursor-default" },
                    react_1.default.createElement("div", { className: "text-[10px] text-slate-500 dark:text-slate-400 truncate" }, t.compatibility),
                    react_1.default.createElement("div", { className: `flex items-center gap-1 text-[11px] font-semibold truncate ${getToneTextClass(inspection.compatibilityTone)}` },
                        react_1.default.createElement("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${getToneDotClass(inspection.compatibilityTone)}`, "aria-hidden": "true" }),
                        react_1.default.createElement("span", { className: "truncate" }, inspection.gameRunning ? t.gameRunningBadge : compatLabel))))),
        react_1.default.createElement("div", { className: "rounded-2xl liquid-glass-card p-2.5 space-y-2" },
            react_1.default.createElement("div", { className: "flex items-center justify-between gap-2" },
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintPathInput, className: "inline-flex items-center gap-1.5 cursor-default" },
                    react_1.default.createElement(lucide_react_1.Folder, { className: "w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#4AE3B5]", "aria-hidden": "true" }),
                    react_1.default.createElement("span", { className: "text-[11.5px] font-semibold text-slate-800 dark:text-slate-200" }, t.gamePathLabel)),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.rescanTitle },
                    react_1.default.createElement("button", { type: "button", onClick: onRescanClick, disabled: isScanning, "aria-label": t.rescanTitle, className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#4AE3B5] hover:text-[#1E40AF] dark:hover:text-[#7CF0CB] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap" },
                        react_1.default.createElement(lucide_react_1.RefreshCw, { className: `w-3 h-3 ${isScanning ? 'animate-spin' : ''}` }),
                        react_1.default.createElement("span", null, t.rescan)))),
            react_1.default.createElement("div", { className: "flex items-center gap-1.5" },
                react_1.default.createElement("label", { htmlFor: "pcm26-game-path", className: "sr-only" }, t.gamePathLabel),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: pathInput ? `${pathInput} — ${t.hintPathInput}` : t.hintPathInput, className: "flex-1 min-w-0 flex" },
                    react_1.default.createElement("input", { id: "pcm26-game-path", type: "text", value: pathInput, onChange: (e) => onPathInputChange(e.target.value), onKeyDown: (e) => {
                            if (e.key === 'Enter')
                                onPathCommit();
                        }, onBlur: () => {
                            if (pathInput.trim() && pathInput.trim() !== inspection.gamePath) {
                                onPathCommit();
                            }
                        }, placeholder: t.gamePathPlaceholder, className: "w-full min-w-0 h-8 px-2.5 rounded-lg liquid-glass-input text-[11.5px] font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#F2CB05] transition-colors" })),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintBrowseButton },
                    react_1.default.createElement("button", { type: "button", onClick: onBrowseClick, className: "h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#19243D] text-[11.5px] font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#223050] transition-colors cursor-pointer shrink-0 whitespace-nowrap" },
                        react_1.default.createElement(lucide_react_1.FolderOpen, { className: "w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#F2CB05]" }),
                        react_1.default.createElement("span", null, t.browse)))))));
}

},"components/TitleBar":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TitleBar = TitleBar;
const react_1 = __importDefault(require("react"));
const lucide_react_1 = require("lucide-react");
const Tooltip_1 = require("./Tooltip");
function TitleBar({ t, theme, language, isMinimized, onToggleTheme, onToggleLanguage, onToggleMinimize, onClose, onDragStart, }) {
    return (react_1.default.createElement("header", { onMouseDown: onDragStart, className: "relative z-20 flex items-center justify-between h-11 px-3 border-b border-white/50 dark:border-white/10 liquid-glass-chrome select-none cursor-grab active:cursor-grabbing shrink-0" },
        react_1.default.createElement("div", { className: "flex items-center gap-2 min-w-0" },
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintDragWindow, preferredSide: "bottom" },
                react_1.default.createElement("span", { className: "inline-flex items-center" },
                    react_1.default.createElement(lucide_react_1.GripVertical, { className: "w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0", "aria-hidden": "true" }))),
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintBrandBadge, preferredSide: "bottom", className: "inline-flex items-center gap-2 min-w-0" },
                react_1.default.createElement("span", { className: "flex items-center justify-center w-6 h-6 rounded-md bg-[#F2CB05] text-[#0B101B] shrink-0 shadow-xs", "aria-hidden": "true" },
                    react_1.default.createElement(lucide_react_1.Flag, { className: "w-3.5 h-3.5 fill-[#0B101B]" })),
                react_1.default.createElement("div", { className: "flex flex-col min-w-0 leading-none" },
                    react_1.default.createElement("div", { className: "flex items-center gap-1.5" },
                        react_1.default.createElement("span", { className: "text-[12.5px] font-bold tracking-normal text-slate-900 dark:text-white whitespace-nowrap" }, "SST \u039E NITOKIN"),
                        react_1.default.createElement("span", { className: "text-[10px] font-mono font-semibold text-amber-600 dark:text-[#F2CB05] whitespace-nowrap" }, "v1.0.4")),
                    react_1.default.createElement("span", { className: "text-[10px] font-medium text-emerald-700 dark:text-[#4AE3B5] truncate mt-0.5" }, t.appTitle)))),
        react_1.default.createElement("div", { className: "flex items-center gap-1.5 shrink-0", onMouseDown: (e) => e.stopPropagation() },
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintLangButton, preferredSide: "bottom" },
                react_1.default.createElement("button", { type: "button", onClick: onToggleLanguage, "aria-label": t.switchLang, className: "h-6 px-2 text-[10.5px] font-semibold rounded-md border border-slate-300/90 dark:border-white/12 bg-white/90 dark:bg-[#131C30]/90 text-slate-700 dark:text-slate-200 hover:border-amber-500/60 dark:hover:border-[#F2CB05]/50 transition-colors cursor-pointer whitespace-nowrap" }, language.toUpperCase())),
            react_1.default.createElement("div", { role: "group", "aria-label": theme === 'dark' ? t.themeDark : t.themeLight, className: "flex items-center p-0.5 rounded-full border border-slate-300/90 dark:border-white/12 bg-white/90 dark:bg-[#131C30]/90" },
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintThemeLight, preferredSide: "bottom" },
                    react_1.default.createElement("button", { type: "button", onClick: () => onToggleTheme('light'), "aria-label": t.themeLight, "aria-pressed": theme === 'light', className: `flex items-center justify-center w-5 h-5 rounded-full transition-colors cursor-pointer ${theme === 'light'
                            ? 'bg-[#F2CB05] text-[#0B101B]'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}` },
                        react_1.default.createElement(lucide_react_1.Sun, { className: "w-3 h-3" }))),
                react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintThemeDark, preferredSide: "bottom" },
                    react_1.default.createElement("button", { type: "button", onClick: () => onToggleTheme('dark'), "aria-label": t.themeDark, "aria-pressed": theme === 'dark', className: `flex items-center justify-center w-5 h-5 rounded-full transition-colors cursor-pointer ${theme === 'dark'
                            ? 'bg-[#1D4ED8] text-white'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}` },
                        react_1.default.createElement(lucide_react_1.Moon, { className: "w-3 h-3" })))),
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintMinimize, preferredSide: "bottom" },
                react_1.default.createElement("button", { type: "button", onClick: onToggleMinimize, "aria-label": isMinimized ? t.restoreWindow : t.minimize, className: "flex items-center justify-center w-6 h-6 rounded-md border border-slate-300/80 dark:border-white/10 bg-white/80 dark:bg-[#131C30]/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1C2842] transition-colors cursor-pointer" },
                    react_1.default.createElement(lucide_react_1.Minus, { className: "w-3.5 h-3.5" }))),
            react_1.default.createElement(Tooltip_1.Tooltip, { text: t.hintClose, preferredSide: "bottom" },
                react_1.default.createElement("button", { type: "button", onClick: onClose, "aria-label": t.closeWindow, className: "flex items-center justify-center w-6 h-6 rounded-md border border-slate-300/80 dark:border-white/10 bg-white/80 dark:bg-[#131C30]/80 text-slate-600 dark:text-slate-300 hover:bg-red-500 hover:text-white hover:border-red-500 transition-colors cursor-pointer" },
                    react_1.default.createElement(lucide_react_1.X, { className: "w-3.5 h-3.5" }))))));
}

},"components/Tooltip":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tooltip = void 0;
const react_1 = __importDefault(require("react"));
const react_dom_1 = require("react-dom");
class Tooltip extends react_1.default.Component {
    constructor() {
        super(...arguments);
        this.state = { visible: false, x: 0, y: 0, side: 'top' };
        this.el = null;
        this.show = () => { if (!this.el || !this.props.text)
            return; const r = this.el.getBoundingClientRect(); let side = this.props.preferredSide || 'top'; if (r.top < 44)
            side = 'bottom';
        else if (innerHeight - r.bottom < 44)
            side = 'top'; this.setState({ visible: true, x: Math.max(120, Math.min(innerWidth - 120, r.left + r.width / 2)), y: side === 'top' ? r.top - 6 : r.bottom + 6, side }); };
        this.hide = () => this.setState({ visible: false });
    }
    render() { const { children, text, className = 'inline-flex' } = this.props; const { visible, x, y, side } = this.state; return react_1.default.createElement("span", { ref: el => this.el = el, onMouseEnter: this.show, onMouseLeave: this.hide, onFocus: this.show, onBlur: this.hide, className: className },
        children,
        visible && (0, react_dom_1.createPortal)(react_1.default.createElement("div", { role: "tooltip", style: { left: x, top: y, transform: side === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)' }, className: "pointer-events-none fixed z-50 max-w-[230px] px-2.5 py-1.5 rounded-lg border border-slate-700/70 dark:border-[#F2CB05]/35 bg-slate-900/95 dark:bg-[#09101E]/95 text-slate-100 text-[11px] font-medium leading-snug shadow-lg backdrop-blur-sm text-center" }, text), document.body)); }
}
exports.Tooltip = Tooltip;

},"core/i18n":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRANSLATIONS = void 0;
exports.detectInitialLanguage = detectInitialLanguage;
function detectInitialLanguage() {
    if (typeof navigator !== 'undefined') {
        const lang = (navigator.language || '').toLowerCase();
        if (lang.startsWith('ru') || lang.startsWith('be') || lang.startsWith('uk')) {
            return 'ru';
        }
        return 'en';
    }
    return 'ru';
}
exports.TRANSLATIONS = {
    ru: {
        appTitle: 'PCM 26 · Russian Flag Fix',
        appSubtitle: 'Восстановление национального флага российских гонщиков',
        gameVersion: 'Версия игры',
        buildId: 'Build ID',
        compatibility: 'Совместимость',
        patchStatus: 'Состояние патча',
        gamePathLabel: 'Папка игры',
        gamePathPlaceholder: 'Укажите корневую папку игры (PCM.exe)',
        browse: 'Обзор',
        rescan: 'Автопоиск',
        rescanTitle: 'Повторно просканировать библиотеки Steam, реестр и стандартные пути',
        flagSectionTitle: 'Национальный флаг',
        flagSubSwap: 'Fix Patch вернет удаленный разработчиками флаг российских гонщиков.',
        flagSubApplied: 'Триколор РФ применён',
        flagOriginal: 'Оригинал',
        flagRestored: 'После восстановления',
        restoreFlag: 'Восстановить флаг',
        removePatch: 'Удалить патч',
        safetyNote: 'Национальность, характеристики, сохранения и русификатор не изменяются.',
        diagnosticsToggle: 'Диагностика',
        tipsToggle: 'Подсказки',
        tipPath: 'Укажите корневую папку Pro Cycling Manager 26, в которой находится файл PCM.exe.',
        tipCompat: 'Перед установкой закрывайте игру и проверяйте статус совместимости и SHA-256.',
        tipSafety: 'Патч меняет только ресурс флага и не затрагивает сохранения, карьеру или русификатор.',
        tipRollback: 'При сбое срабатывает автооткат; удалить патч можно кнопкой «Удалить патч».',
        authorLabel: 'Разработчик:',
        authorName: 'Tin Niko',
        authorWebsiteTitle: 'Официальный сайт автора Tin Niko',
        authorTelegramTitle: 'Telegram-канал автора Tin Niko',
        authorGithubTitle: 'GitHub автора Tin Niko',
        statusReady: 'Готов к работе',
        statusScanning: 'Сканирование системы…',
        statusSpecifyFolder: 'Укажите корневую папку игры',
        statusPatched: 'Патч установлен и проверен (SHA-256)',
        statusGameRunning: 'Закройте Pro Cycling Manager 26 перед изменением файлов',
        statusIncompatible: 'Установка заблокирована',
        compatNeedsFolder: 'Ожидает папку',
        compatCompatible: 'К проверке',
        compatGameRunning: 'Игра запущена',
        compatIncompatible: 'Несовместима',
        patchNeedsFolder: 'Не проверен',
        patchNotInstalled: 'Не установлен',
        patchInstalled: 'Установлен',
        patchIncompatible: 'Недоступен',
        reasonMissingExe: 'В выбранной папке не найден исполняемый файл PCM 26.',
        reasonInvalidPe: 'Файл PCM.exe повреждён или не является исполняемым файлом Windows.',
        reasonGameRunning: 'Обнаружен запущенный процесс PCM.exe.',
        reasonMissingPatchResource: 'Целевой ресурс флага (Gui/flags/rus.png или пакет патча) не найден в папке игры. Исходные файлы патча не вложены в проект.',
        reasonHashMismatch: 'Контрольная сумма SHA-256 не совпадает с ожидаемым состоянием.',
        reasonCorruptBackup: 'Контрольная запись патча отсутствует или повреждена.',
        toastInstallSuccess: 'Российский флаг восстановлен. SHA-256 подтверждён.',
        toastUninstallSuccess: 'Патч удалён. Оригинальные файлы не менялись.',
        toastErrorPrefix: 'Ошибка:',
        diagEnvironment: 'Среда',
        diagDistribution: 'Версия',
        diagDetection: 'Поиск',
        diagTargetFile: 'Целевой файл',
        diagOriginalSha: 'Исходный SHA-256',
        diagCurrentSha: 'Текущий SHA-256',
        diagBackupSha: 'Резервный SHA-256',
        diagLogTitle: 'Журнал проверок',
        minimize: 'Свернуть',
        restoreWindow: 'Развернуть окно',
        closeWindow: 'Закрыть',
        windowClosedTitle: 'SST Ξ NITOKIN — PCM 26 Russian Flag Fix',
        windowClosedHint: 'Окно утилиты закрыто.',
        reopenWindow: 'Открыть снова',
        distSteam: 'Steam',
        distStandalone: 'Автономная',
        distUnknown: 'Не определена',
        detectSteam: 'Библиотека Steam',
        detectRegistry: 'Реестр Windows',
        detectStandard: 'Стандартный путь',
        detectManual: 'Выбрано вручную',
        detectSaved: 'Сохранённый путь',
        detectNone: 'Не найдено',
        themeLight: 'Светлая тема',
        themeDark: 'Тёмная тема',
        switchLang: 'Переключить язык интерфейса (RU / EN)',
        gameRunningBadge: 'PCM.exe активен',
        hintDragWindow: 'Удерживайте шапку окна, чтобы переместить его по экрану',
        hintBrandBadge: 'SST Ξ NITOKIN — утилита восстановления российского флага для PCM 26',
        hintLangButton: 'Переключить язык интерфейса между русским и английским',
        hintThemeLight: 'Включить светлую тему оформления',
        hintThemeDark: 'Включить тёмную тему оформления',
        hintMinimize: 'Свернуть или развернуть содержимое окна',
        hintClose: 'Закрыть окно утилиты',
        hintGameVersion: 'Версия из ресурса EXE; * — предположение по имени папки',
        hintBuildId: 'Идентификатор сборки Steam из файла appmanifest (если доступен)',
        hintPatchStatus: 'Текущее состояние патча восстановления флага',
        hintCompatibility: 'Результат проверки PCM.exe, запущенных процессов и целевых ресурсов',
        hintPathInput: 'Полный путь к корневой папке с игрой (нажмите Enter для проверки)',
        hintBrowseButton: 'Открыть проводник и выбрать папку с установленной игрой',
        hintFlagOriginal: 'Исходный белый флаг, отображаемый в игре по умолчанию',
        hintFlagArrow: 'Безопасная замена ресурса флага без изменения базы гонщиков',
        hintFlagRestored: 'Российский триколор после применения патча',
        hintRestoreButton: 'Создать резервную копию, проверить SHA-256 и восстановить российский флаг',
        hintRemoveButton: 'Удалить патч и вернуть исходный файл из резервной копии',
        hintStatusLine: 'Текущее состояние утилиты и последней проверки',
        hintDiagnosticsButton: 'Открыть или скрыть техническую диагностику и хеши SHA-256',
        hintTipsButton: 'Показать или скрыть краткую справку по работе с утилитой',
    },
    en: {
        appTitle: 'PCM 26 · Russian Flag Fix',
        appSubtitle: 'Restore the Russian national flag for Russian riders',
        gameVersion: 'Game Version',
        buildId: 'Build ID',
        compatibility: 'Compatibility',
        patchStatus: 'Patch Status',
        gamePathLabel: 'Game Folder',
        gamePathPlaceholder: 'Select game root folder (PCM.exe)',
        browse: 'Browse',
        rescan: 'Auto-scan',
        rescanTitle: 'Rescan Steam libraries, Windows Registry, and standard install paths',
        flagSectionTitle: 'National Flag',
        flagSubSwap: 'Fix Patch restores the Russian riders’ flag removed by the developers.',
        flagSubApplied: 'Russian tricolor active',
        flagOriginal: 'Original',
        flagRestored: 'After restore',
        restoreFlag: 'Restore Flag',
        removePatch: 'Remove Patch',
        safetyNote: 'Rider nationality, stats, saves, and localization remain untouched.',
        diagnosticsToggle: 'Diagnostics',
        tipsToggle: 'Tips',
        tipPath: 'Select the Pro Cycling Manager 26 root folder containing PCM.exe.',
        tipCompat: 'Close the game before patching and confirm compatibility and SHA-256 checks.',
        tipSafety: 'Only the flag texture resource is touched; saves, careers, and localization stay intact.',
        tipRollback: 'Write errors trigger automatic rollback; use Remove Patch to restore the original file.',
        authorLabel: 'Developer:',
        authorName: 'Tin Niko',
        authorWebsiteTitle: 'Tin Niko Official Website',
        authorTelegramTitle: 'Tin Niko Telegram',
        authorGithubTitle: 'Tin Niko GitHub',
        statusReady: 'Ready',
        statusScanning: 'Scanning system…',
        statusSpecifyFolder: 'Select the game root folder',
        statusPatched: 'Patch installed and SHA-256 verified',
        statusGameRunning: 'Close Pro Cycling Manager 26 before modifying files',
        statusIncompatible: 'Installation blocked',
        compatNeedsFolder: 'Awaiting folder',
        compatCompatible: 'Ready to check',
        compatGameRunning: 'Game running',
        compatIncompatible: 'Incompatible',
        patchNeedsFolder: 'Not checked',
        patchNotInstalled: 'Not installed',
        patchInstalled: 'Installed',
        patchIncompatible: 'Unavailable',
        reasonMissingExe: 'The PCM 26 executable was not found in the selected folder.',
        reasonInvalidPe: 'PCM.exe is corrupted or not a valid Windows PE binary.',
        reasonGameRunning: 'Running PCM.exe process detected.',
        reasonMissingPatchResource: 'Target flag resource (Gui/flags/rus.png or patch payload) was not found in the game folder. Original patch source files were not bundled.',
        reasonHashMismatch: 'SHA-256 checksum does not match expected state.',
        reasonCorruptBackup: 'Patch verification record is missing or damaged.',
        toastInstallSuccess: 'Russian flag restored. SHA-256 verified.',
        toastUninstallSuccess: 'Patch removed. Original game files untouched.',
        toastErrorPrefix: 'Error:',
        diagEnvironment: 'Runtime',
        diagDistribution: 'Edition',
        diagDetection: 'Source',
        diagTargetFile: 'Target file',
        diagOriginalSha: 'Original SHA-256',
        diagCurrentSha: 'Current SHA-256',
        diagBackupSha: 'Backup SHA-256',
        diagLogTitle: 'Diagnostic Log',
        minimize: 'Minimize',
        restoreWindow: 'Restore window',
        closeWindow: 'Close',
        windowClosedTitle: 'SST Ξ NITOKIN — PCM 26 Russian Flag Fix',
        windowClosedHint: 'Utility window closed.',
        reopenWindow: 'Reopen',
        distSteam: 'Steam',
        distStandalone: 'Standalone',
        distUnknown: 'Unknown',
        detectSteam: 'Steam Library',
        detectRegistry: 'Windows Registry',
        detectStandard: 'Standard Path',
        detectManual: 'Manual Selection',
        detectSaved: 'Saved Path',
        detectNone: 'Not detected',
        themeLight: 'Light theme',
        themeDark: 'Dark theme',
        switchLang: 'Switch interface language (RU / EN)',
        gameRunningBadge: 'PCM.exe running',
        hintDragWindow: 'Drag the title bar to reposition the window',
        hintBrandBadge: 'SST Ξ NITOKIN — PCM 26 Russian Flag restoration utility',
        hintLangButton: 'Switch interface language between Russian and English',
        hintThemeLight: 'Switch to light theme',
        hintThemeDark: 'Switch to dark theme',
        hintMinimize: 'Minimize or restore the utility window',
        hintClose: 'Close the utility window',
        hintGameVersion: 'Version from EXE resource; * — inferred from folder name',
        hintBuildId: 'Steam Build ID parsed from appmanifest (if available)',
        hintPatchStatus: 'Current installation state of the flag patch',
        hintCompatibility: 'Compatibility check across PCM.exe, running processes, and flag resources',
        hintPathInput: 'Path to the Pro Cycling Manager 26 root folder (press Enter to inspect)',
        hintBrowseButton: 'Browse and select the game installation folder',
        hintFlagOriginal: 'Default neutral white flag shown in-game',
        hintFlagArrow: 'Safe flag resource replacement without altering rider stats or nationalities',
        hintFlagRestored: 'Restored Russian tricolor flag after applying the patch',
        hintRestoreButton: 'Create a separate verified PAK and check SHA-256',
        hintRemoveButton: 'Remove only the verified PAK',
        hintStatusLine: 'Current operational status and latest check result',
        hintDiagnosticsButton: 'Expand or collapse technical diagnostics and SHA-256 hashes',
        hintTipsButton: 'Show or hide quick usage tips for the utility',
    },
};

},"core/patchEngine":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

},"icons":function(module,exports,require){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Terminal = exports.Send = exports.HelpCircle = exports.Globe = exports.Github = exports.ChevronUp = exports.ChevronDown = exports.ShieldAlert = exports.RotateCcw = exports.CheckCircle2 = exports.ArrowRight = exports.ShieldCheck = exports.RefreshCw = exports.FolderOpen = exports.Folder = exports.X = exports.Sun = exports.Moon = exports.Minus = exports.GripVertical = exports.Flag = void 0;
const react_1 = __importDefault(require("react"));
const p = (d) => react_1.default.createElement("path", { d: d });
const paths = {
    Flag: p('M4 22V4m0 1c5-5 10 5 15 0v12c-5 5-10-5-15 0'),
    GripVertical: react_1.default.createElement(react_1.default.Fragment, null, [9, 15].flatMap(x => [5, 12, 19].map(y => react_1.default.createElement("circle", { key: x + ',' + y, cx: x, cy: y, r: "1" })))),
    Minus: p('M5 12h14'), X: p('m18 6-12 12M6 6l12 12'), Moon: p('M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6.5 6.5 0 0 0 8.268 8.268c.344-.215.826-.004.803.401'),
    Sun: react_1.default.createElement(react_1.default.Fragment, null,
        react_1.default.createElement("circle", { cx: "12", cy: "12", r: "4" }),
        p('M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42')),
    Folder: p('M20 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l2 2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z'), FolderOpen: p('M6 20h13a2 2 0 0 0 1.9-1.4l2-6.1A2 2 0 0 0 21 10H7a2 2 0 0 0-1.9 1.4L3 18m0 0V6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v2M3 18a2 2 0 0 0 2 2h1'),
    RefreshCw: p('M20 7v5h-5M4 17v-5h5m-4.1-3a8 8 0 0 1 13.2-3L20 12M4 12l1.9 6A8 8 0 0 0 19.1 15'), ShieldCheck: p('M12 22S3 18 3 10V5l9-3 9 3v5c0 8-9 12-9 12Zm-3-10 2 2 4-4'),
    ArrowRight: p('M5 12h14m-7-7 7 7-7 7'), CheckCircle2: react_1.default.createElement(react_1.default.Fragment, null,
        react_1.default.createElement("circle", { cx: "12", cy: "12", r: "10" }),
        p('m9 12 2 2 4-4')), RotateCcw: p('M3 12a9 9 0 1 1 9 9M3 12V4m0 8h8'), ShieldAlert: p('M12 22S3 18 3 10V5l9-3 9 3v5c0 8-9 12-9 12ZM12 8v4m0 4h.01'),
    ChevronDown: p('m6 9 6 6 6-6'), ChevronUp: p('m6 15 6-6 6 6'), Github: p('M9 19c-4.3 1.3-4.3-2.5-6-3m12 6v-3.5a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6a4.7 4.7 0 0 0-1.3-3.3 4.4 4.4 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.5 11.5 0 0 0-6 0C6.5 3.3 5.5 3.6 5.5 3.6a4.4 4.4 0 0 0-.1 3.3A4.7 4.7 0 0 0 4.1 10.2c0 4.7 2.8 5.7 5.5 6a3 3 0 0 0-.8 2.3V22'), Globe: react_1.default.createElement(react_1.default.Fragment, null,
        react_1.default.createElement("circle", { cx: "12", cy: "12", r: "10" }),
        react_1.default.createElement("ellipse", { cx: "12", cy: "12", rx: "4", ry: "10" }),
        p('M2 12h20')), HelpCircle: react_1.default.createElement(react_1.default.Fragment, null,
        react_1.default.createElement("circle", { cx: "12", cy: "12", r: "10" }),
        p('M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3m.1 4h.01')), Send: p('m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13'), Terminal: p('m4 6 6 6-6 6m8 0h8')
};
const icon = (name) => (props) => react_1.default.createElement("svg", { xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", ...props }, paths[name]);
exports.Flag = icon('Flag'), exports.GripVertical = icon('GripVertical'), exports.Minus = icon('Minus'), exports.Moon = icon('Moon'), exports.Sun = icon('Sun'), exports.X = icon('X'), exports.Folder = icon('Folder'), exports.FolderOpen = icon('FolderOpen'), exports.RefreshCw = icon('RefreshCw'), exports.ShieldCheck = icon('ShieldCheck'), exports.ArrowRight = icon('ArrowRight'), exports.CheckCircle2 = icon('CheckCircle2'), exports.RotateCcw = icon('RotateCcw'), exports.ShieldAlert = icon('ShieldAlert'), exports.ChevronDown = icon('ChevronDown'), exports.ChevronUp = icon('ChevronUp'), exports.Github = icon('Github'), exports.Globe = icon('Globe'), exports.HelpCircle = icon('HelpCircle'), exports.Send = icon('Send'), exports.Terminal = icon('Terminal');

},"utils/windowStorage":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSavedTheme = loadSavedTheme;
exports.saveTheme = saveTheme;
exports.loadSavedLanguage = loadSavedLanguage;
exports.saveLanguage = saveLanguage;
exports.loadSavedGamePath = loadSavedGamePath;
exports.saveGamePath = saveGamePath;
exports.loadSavedWindowOffset = loadSavedWindowOffset;
exports.saveWindowOffset = saveWindowOffset;
const KEYS = {
    theme: 'sst_pcm26_flagfix_theme',
    lang: 'sst_pcm26_flagfix_lang',
    gamePath: 'sst_pcm26_flagfix_path',
    windowPos: 'sst_pcm26_flagfix_winpos',
};
function loadSavedTheme() {
    try {
        const val = localStorage.getItem(KEYS.theme);
        if (val === 'light' || val === 'dark')
            return val;
    }
    catch {
        // Ignore storage errors
    }
    return 'dark';
}
function saveTheme(theme) {
    try {
        localStorage.setItem(KEYS.theme, theme);
    }
    catch {
        // Ignore
    }
}
function loadSavedLanguage() {
    try {
        const val = localStorage.getItem(KEYS.lang);
        if (val === 'ru' || val === 'en')
            return val;
    }
    catch {
        // Ignore
    }
    return null;
}
function saveLanguage(lang) {
    try {
        localStorage.setItem(KEYS.lang, lang);
    }
    catch {
        // Ignore
    }
}
function loadSavedGamePath() {
    try {
        return localStorage.getItem(KEYS.gamePath) || '';
    }
    catch {
        return '';
    }
}
function saveGamePath(path) {
    try {
        if (path.trim()) {
            localStorage.setItem(KEYS.gamePath, path.trim());
        }
    }
    catch {
        // Ignore
    }
}
function loadSavedWindowOffset() {
    try {
        const raw = localStorage.getItem(KEYS.windowPos);
        if (!raw)
            return { x: 0, y: 0 };
        const parsed = JSON.parse(raw);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
            return { x: parsed.x, y: parsed.y };
        }
    }
    catch {
        // Ignore
    }
    return { x: 0, y: 0 };
}
function saveWindowOffset(offset) {
    try {
        localStorage.setItem(KEYS.windowPos, JSON.stringify(offset));
    }
    catch {
        // Ignore
    }
}

}};const c={};function load(id){if(id==='react')return window.React;if(id==='react-dom')return window.ReactDOM;if(id==='lucide-react')id='icons';if(c[id])return c[id].exports;if(!m[id])throw Error('Missing module '+id);const a=c[id]={exports:{}};m[id](a,a.exports,function(name){if(name[0]!=='.')return load(name);const p=id.split('/');p.pop();for(const n of name.split('/')){if(n==='..')p.pop();else if(n!=='.')p.push(n);}return load(p.join('/').replace(/\.tsx?$/,''))});return a.exports}load('App');})();
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[target="_blank"]');if(!a)return;e.preventDefault();var token=location.pathname.split('/')[1];fetch('/'+token+'/api/open-link',{method:'POST',headers:{'Content-Type':'application/json','X-FlagFix-Session':token},body:JSON.stringify({path:a.href})}).catch(function(){});});
