package main

import (
	"fmt"
	"log"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync/atomic"
	"syscall"
	"unsafe"
)

// Own WS_POPUP window, no WS_CAPTION, no browser automation or foreign HWNDs.
// COM is called only on the locked STA UI thread.
const wsPopup = 0x80000000
const wsClipChildren = 0x02000000
const wsExAppWindow = 0x00040000
const startupTimer = 77

var ole = syscall.NewLazyDLL("ole32.dll")
var controller, webview uintptr
var nativeURL string
var hostError error
var hostBusy *atomic.Bool
var ready bool
var hostConnected atomic.Bool

type winClass struct {
	Size, Style                        uint32
	WndProc                            uintptr
	ClsExtra, WndExtra                 int32
	Instance, Icon, Cursor, Background uintptr
	Menu, Name                         *uint16
	SmallIcon                          uintptr
}
type winMsg struct {
	Hwnd           uintptr
	Message        uint32
	WParam, LParam uintptr
	Time           uint32
	Pt             winPoint
	Private        uint32
}

func comCall(obj uintptr, index int, args ...uintptr) uintptr {
	v := *(*uintptr)(unsafe.Pointer(obj))
	fn := *(*uintptr)(unsafe.Pointer(v + uintptr(index)*unsafe.Sizeof(uintptr(0))))
	a := append([]uintptr{obj}, args...)
	r, _, _ := syscall.SyscallN(fn, a...)
	return r
}
func hrFailed(hr uintptr) bool { return int32(uint32(hr)) < 0 }
func checkHR(label string, hr uintptr) error {
	if hrFailed(hr) {
		return fmt.Errorf("%s: HRESULT 0x%08X", label, uint32(hr))
	}
	return nil
}
func nativeFail(e error) {
	if hostError == nil {
		hostError = e
		log.Print(e)
	}
	if h := appWindow(); h != 0 {
		uw("PostMessageW", h, 0x10, 0, 0)
	}
}
func resizeController(h uintptr) {
	if controller == 0 || uw("IsIconic", h) != 0 {
		return
	}
	var r winRect
	if uw("GetClientRect", h, uintptr(unsafe.Pointer(&r))) != 0 {
		comCall(controller, 6, uintptr(unsafe.Pointer(&r)))
	}
}
func destroyHost(h uintptr) {
	if hostBusy != nil && hostBusy.Load() {
		return
	}
	if controller != 0 {
		comCall(controller, 24)
		if webview != 0 {
			comCall(webview, 2)
			webview = 0
		}
		comCall(controller, 2)
		controller = 0
	}
	uw("DestroyWindow", h)
}

var hostProc = syscall.NewCallback(func(h, msg, w, l uintptr) uintptr {
	switch msg {
	case 0x0005: // WM_SIZE
		if controller != 0 {
			if w == 1 {
				comCall(controller, 4, 0)
			} else {
				resizeController(h)
				comCall(controller, 4, 1)
			}
		}
		if w != 1 {
			applyRegion(h)
		}
		return 0
	case 0x0003:
		if controller != 0 {
			comCall(controller, 23)
		}
		return 0 // WM_MOVE
	case 0x0007:
		if controller != 0 {
			comCall(controller, 12, 0)
		}
		return 0 // focus
	case 0x02E0: // WM_DPICHANGED
		if l != 0 {
			r := *(*winRect)(unsafe.Pointer(l))
			uw("SetWindowPos", h, 0, uintptr(r.Left), uintptr(r.Top), uintptr(r.Right-r.Left), uintptr(r.Bottom-r.Top), swpNoZOrder|swpNoActivate)
		}
		return 0
	case wmFit:
		fitWindow(int(w), int(l))
		return 0
	case wmAction:
		switch w {
		case 1:
			uw("ShowWindow", h, 6)
		case 2:
			destroyHost(h)
		case 3:
			if uw("GetAsyncKeyState", 1)&0x8000 != 0 {
				uw("ReleaseCapture")
				var p winPoint
				uw("GetCursorPos", uintptr(unsafe.Pointer(&p)))
				pos := uintptr(uint32(uint16(p.X)) | uint32(uint16(p.Y))<<16)
				uw("SendMessageW", h, 0x00A1, 2, pos)
			}
		}
		return 0
	case 0x0113:
		if w == startupTimer {
			if ready && hostConnected.Load() {
				uw("KillTimer", h, startupTimer)
			} else {
				nativeFail(fmt.Errorf("WebView2 interface startup timed out (45 seconds); controller ready=%v, UI connected=%v", ready, hostConnected.Load()))
			}
		}
		return 0
	case 0x0010:
		destroyHost(h)
		return 0
	case 0x0002:
		nativeWindow.Store(0)
		uw("PostQuitMessage", 0)
		return 0
	}
	return uw("DefWindowProcW", h, msg, w, l)
})

// Callback objects implement IUnknown and their specific completion interfaces.
// They are static for the full lifetime of the app.
type comGUID struct {
	D1     uint32
	D2, D3 uint16
	D4     [8]byte
}
type completion struct {
	Vtable *[4]uintptr
	IID    comGUID
	Refs   atomic.Uint32
}

var iidUnknown = comGUID{0, 0, 0, [8]byte{0xc0, 0, 0, 0, 0, 0, 0, 0x46}}
var envHandler, ctlHandler completion
var queryHandler = syscall.NewCallback(func(this, iid, out uintptr) uintptr {
	if out == 0 {
		return 0x80004003
	}
	*(*uintptr)(unsafe.Pointer(out)) = 0
	if iid == 0 {
		return 0x80004003
	}
	p := (*completion)(unsafe.Pointer(this))
	g := *(*comGUID)(unsafe.Pointer(iid))
	if g != iidUnknown && g != p.IID {
		return 0x80004002
	}
	*(*uintptr)(unsafe.Pointer(out)) = this
	p.Refs.Add(1)
	return 0
})
var addHandler = syscall.NewCallback(func(this uintptr) uintptr { return uintptr((*completion)(unsafe.Pointer(this)).Refs.Add(1)) })
var releaseHandler = syscall.NewCallback(func(this uintptr) uintptr {
	p := (*completion)(unsafe.Pointer(this))
	for {
		n := p.Refs.Load()
		if n == 0 {
			return 0
		}
		if p.Refs.CompareAndSwap(n, n-1) {
			return uintptr(n - 1)
		}
	}
})
var envInvoke = syscall.NewCallback(func(this, hr, env uintptr) uintptr {
	if hrFailed(hr) || env == 0 {
		nativeFail(fmt.Errorf("WebView2 environment failed: 0x%08X", uint32(hr)))
		return 0
	}
	h := appWindow()
	if h == 0 {
		return 0
	}
	if e := checkHR("CreateCoreWebView2Controller", comCall(env, 3, h, uintptr(unsafe.Pointer(&ctlHandler)))); e != nil {
		nativeFail(e)
	}
	return 0
})
var ctlInvoke = syscall.NewCallback(func(this, hr, ctl uintptr) uintptr {
	if hrFailed(hr) || ctl == 0 {
		nativeFail(fmt.Errorf("WebView2 controller failed: 0x%08X", uint32(hr)))
		return 0
	}
	h := appWindow()
	if h == 0 {
		return 0
	}
	controller = ctl
	comCall(ctl, 1)
	if e := checkHR("get_CoreWebView2", comCall(ctl, 25, uintptr(unsafe.Pointer(&webview)))); e != nil || webview == 0 {
		nativeFail(fmt.Errorf("WebView2 interface missing: %v", e))
		return 0
	}
	var opts uintptr
	if !hrFailed(comCall(webview, 3, uintptr(unsafe.Pointer(&opts)))) && opts != 0 {
		for _, i := range []int{6, 10, 12, 14, 16, 18} {
			comCall(opts, i, 0)
		}
		comCall(opts, 2)
	}
	resizeController(h)
	if e := checkHR("Navigate", comCall(webview, 5, uintptr(unsafe.Pointer(wide(nativeURL))))); e != nil {
		nativeFail(e)
		return 0
	}
	ready = true
	comCall(ctl, 4, 1)
	uw("ShowWindow", h, 5)
	uw("UpdateWindow", h)
	log.Print("Native WS_POPUP WebView2 controller ready")
	return 0
})
var envVtable = [4]uintptr{queryHandler, addHandler, releaseHandler, envInvoke}
var ctlVtable = [4]uintptr{queryHandler, addHandler, releaseHandler, ctlInvoke}

func initCallbacks() {
	envHandler.Vtable = &envVtable
	envHandler.IID = comGUID{0x4E8A3389, 0xC9D8, 0x4BD2, [8]byte{0xB6, 0xB5, 0x12, 0x4F, 0xEE, 0x6C, 0xC1, 0x4D}}
	envHandler.Refs.Store(1)
	ctlHandler.Vtable = &ctlVtable
	ctlHandler.IID = comGUID{0x6C4819F3, 0xC9B7, 0x4260, [8]byte{0x81, 0x27, 0xC9, 0xF5, 0xBD, 0xE7, 0xF6, 0x8C}}
	ctlHandler.Refs.Store(1)
}

func versionOrder(a, b string) bool {
	aa, bb := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < len(aa) && i < len(bb); i++ {
		x, _ := strconv.Atoi(aa[i])
		y, _ := strconv.Atoi(bb[i])
		if x != y {
			return x > y
		}
	}
	return a > b
}
func runtimeDLL() string {
	// Standard Evergreen locations; only the WebView2 runtime, never the Edge browser.
	for _, base := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles"), os.Getenv("LOCALAPPDATA")} {
		if base == "" {
			continue
		}
		dir := filepath.Join(base, "Microsoft", "EdgeWebView", "Application")
		entries, _ := os.ReadDir(dir)
		sort.Slice(entries, func(i, j int) bool { return versionOrder(entries[i].Name(), entries[j].Name()) })
		for _, entry := range entries {
			if !entry.IsDir() {
				continue
			}
			p := filepath.Join(dir, entry.Name(), "EBWebView", "x64", "EmbeddedBrowserWebView.dll")
			if st, e := os.Stat(p); e == nil && st.Mode().IsRegular() {
				return p
			}
		}
	}
	return ""
}
func startWebView(profile string) error {
	// Prefer the documented SDK loader if supplied beside this app. The standalone
	// build uses the installed runtime's internal loader export as a fallback.
	exe, _ := os.Executable()
	loader := filepath.Join(filepath.Dir(exe), "WebView2Loader.dll")
	cb := uintptr(unsafe.Pointer(&envHandler))
	profilePtr := wide(profile)
	defer runtime.KeepAlive(profilePtr)
	path := uintptr(unsafe.Pointer(profilePtr))
	if st, e := os.Stat(loader); e == nil && st.Mode().IsRegular() {
		dll := syscall.NewLazyDLL(loader)
		proc := dll.NewProc("CreateCoreWebView2EnvironmentWithOptions")
		if proc.Find() == nil {
			log.Print("Using SDK WebView2Loader.dll")
			hr, _, _ := proc.Call(0, path, 0, cb)
			return checkHR("CreateCoreWebView2EnvironmentWithOptions", hr)
		}
	}
	p := runtimeDLL()
	if p == "" {
		return fmt.Errorf("Не найден Microsoft Edge WebView2 Runtime. Установите Evergreen Runtime: https://developer.microsoft.com/microsoft-edge/webview2/ ")
	}
	log.Print("Using installed WebView2 runtime: ", p)
	// The internal ABI is used by open-source WebView2 loaders. Keep its module loaded until process exit.
	mod, _, e := kernel.NewProc("LoadLibraryExW").Call(uintptr(unsafe.Pointer(wide(p))), 0, 8)
	if mod == 0 {
		return fmt.Errorf("Load WebView2 runtime: %v", e)
	}
	fn, _, e := kernel.NewProc("GetProcAddress").Call(mod, uintptr(unsafe.Pointer(syscall.StringBytePtr("CreateWebViewEnvironmentWithOptionsInternal"))))
	if fn == 0 {
		return fmt.Errorf("WebView2 loader export missing: %v", e)
	}
	hr, _, _ := syscall.SyscallN(fn, 1, 0, path, 0, cb)
	return checkHR("CreateWebViewEnvironmentWithOptionsInternal", hr)
}
func runNativeWindow(url, profile string, s settings, busy *atomic.Bool) error {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	hr, _, _ := ole.NewProc("CoInitializeEx").Call(0, 2)
	if e := checkHR("CoInitializeEx", hr); e != nil {
		return e
	}
	defer ole.NewProc("CoUninitialize").Call()
	hostBusy = busy
	nativeURL = url
	hostError = nil
	ready = false
	hostConnected.Store(false)
	initCallbacks()
	if e := os.MkdirAll(profile, 0700); e != nil {
		return e
	}
	os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--no-proxy-server")
	class := wide("SST_NITOKIN_FlagFixNativeWindow")
	instance := k("GetModuleHandleW", 0)
	cursor := uw("LoadCursorW", 0, 32512)
	// RT_GROUP_ICON 101 is embedded by app_icon_windows_amd64.syso.
	icon := uw("LoadIconW", instance, 101)
	if icon == 0 {
		icon = uw("LoadIconW", 0, 32512)
	}
	smallIcon := uw("LoadImageW", instance, 101, 1, uw("GetSystemMetrics", 49), uw("GetSystemMetrics", 50), 0x8000)
	if smallIcon == 0 {
		smallIcon = icon
	}
	wc := winClass{Size: uint32(unsafe.Sizeof(winClass{})), WndProc: hostProc, Instance: instance, Cursor: cursor, Icon: icon, SmallIcon: smallIcon, Name: class}
	if uw("RegisterClassExW", uintptr(unsafe.Pointer(&wc))) == 0 {
		return fmt.Errorf("RegisterClassExW failed")
	}
	// Start hidden. First presentation is from the controller completion callback.
	h := uw("CreateWindowExW", wsExAppWindow, uintptr(unsafe.Pointer(class)), uintptr(unsafe.Pointer(wide(windowTitle))), wsPopup|wsClipChildren, 0, 0, 520, 503, 0, 0, instance, 0)
	if h == 0 {
		return fmt.Errorf("CreateWindowExW failed")
	}
	nativeWindow.Store(h)
	uw("SendMessageW", h, 0x80, 1, icon)      // WM_SETICON, ICON_BIG
	uw("SendMessageW", h, 0x80, 0, smallIcon) // ICON_SMALL
	defer func() {
		if appWindow() != 0 {
			destroyHost(h)
		}
	}()
	dpi := windowDPI(h)
	w, hh := 520*dpi/96, 503*dpi/96
	work := windowWork(h)
	r := winRect{Left: work.Left + (work.Right-work.Left-w)/2, Top: work.Top + (work.Bottom-work.Top-hh)/2}
	if s.Position {
		r.Left = s.X
		r.Top = s.Y
		uw("SetWindowPos", h, 0, uintptr(r.Left), uintptr(r.Top), uintptr(w), uintptr(hh), swpNoZOrder|swpNoActivate)
		work = windowWork(h)
		dpi = windowDPI(h)
		w, hh = 520*dpi/96, 503*dpi/96
	}
	x, y, w, hh := constrain(r, w, hh, work)
	uw("SetWindowPos", h, 0, uintptr(x), uintptr(y), uintptr(w), uintptr(hh), swpNoZOrder|swpNoActivate)
	applyRegion(h)
	if uw("SetTimer", h, startupTimer, 45000, 0) == 0 {
		return fmt.Errorf("SetTimer failed")
	}
	if e := startWebView(profile); e != nil {
		return e
	}
	var msg winMsg
	for {
		res := int32(uw("GetMessageW", uintptr(unsafe.Pointer(&msg)), 0, 0, 0))
		if res == 0 {
			break
		}
		if res < 0 {
			return fmt.Errorf("GetMessageW failed")
		}
		uw("TranslateMessage", uintptr(unsafe.Pointer(&msg)))
		uw("DispatchMessageW", uintptr(unsafe.Pointer(&msg)))
	}
	return hostError
}
