// Opens the game in the Mac's own WebKit, the engine of Safari, as an iPad would: prints errors and the memory of its two processes, and takes a picture (AGENTS.md, Safari).
// swiftc -O scripts/webkit.swift -o wk ; wk <address> <seconds> <picture.png> [script run at the start; say(…) prints]. W and H set the size of the window
import AppKit
import WebKit
let A=CommandLine.arguments, secs=Double(A[2])!
func mem(_ pid:Int32)->(Double,Double){ var u=rusage_info_v4(); let r=withUnsafeMutablePointer(to:&u){ $0.withMemoryRebound(to:rusage_info_t?.self,capacity:1){ proc_pid_rusage(pid,RUSAGE_INFO_V4,$0) } }; return r==0 ? (Double(u.ri_phys_footprint)/1048576,Double(u.ri_lifetime_max_phys_footprint)/1048576):(-1,-1) }
class D:NSObject,WKNavigationDelegate,WKScriptMessageHandler{
 func webViewWebContentProcessDidTerminate(_ w:WKWebView){print("*** WEB PROCESS DIED",t());fflush(stdout)}
 func webView(_ w:WKWebView,didFail n:WKNavigation!,withError e:Error){print("fail",e)}
 func webView(_ w:WKWebView,didFailProvisionalNavigation n:WKNavigation!,withError e:Error){print("fail",e)}
 func userContentController(_ c:WKUserContentController,didReceive m:WKScriptMessage){print(t(),"page:",m.body);fflush(stdout)} }
let t0=Date(); func t()->String{String(format:"%5.1f",Date().timeIntervalSince(t0))}
let app=NSApplication.shared; app.setActivationPolicy(.accessory)
let c=WKWebViewConfiguration(), d=D(); c.websiteDataStore = .nonPersistent()
let pre="Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});window.say=m=>webkit.messageHandlers.say.postMessage(String(m));addEventListener('error',e=>say('error '+e.message));addEventListener('unhandledrejection',e=>say('reject '+(e.reason&&e.reason.message||e.reason)));"+(A.count>4 ? A[4]:"")
c.userContentController.addUserScript(WKUserScript(source:pre,injectionTime:.atDocumentStart,forMainFrameOnly:true)); c.userContentController.add(d,name:"say")
let W=Double(ProcessInfo.processInfo.environment["W"] ?? "1180")!,H=Double(ProcessInfo.processInfo.environment["H"] ?? "820")!
let w=WKWebView(frame:NSRect(x:0,y:0,width:W,height:H),configuration:c); w.navigationDelegate=d
let win=NSWindow(contentRect:NSRect(x:40,y:40,width:W,height:H),styleMask:[.titled],backing:.buffered,defer:false); win.contentView=w; win.level = .floating; win.orderFrontRegardless(); app.activate(ignoringOtherApps:true)
w.load(URLRequest(url:URL(string:A[1])!))
var top=0.0, last=""
Timer.scheduledTimer(withTimeInterval:0.5,repeats:true){ _ in
 let p=(w.value(forKey:"_webProcessIdentifier") as? NSNumber)?.int32Value ?? 0, g=(w.value(forKey:"_gpuProcessIdentifier") as? NSNumber)?.int32Value ?? 0
 let a=mem(p), b=mem(g); top=max(top,a.0+b.0); let n=Date().timeIntervalSince(t0)
 let l=String(format:"%@ web %5.0f (max %5.0f)  gpu %5.0f (max %5.0f)  sum %5.0f",t(),a.0,a.1,b.0,b.1,a.0+b.0)
 if ProcessInfo.processInfo.environment["PIDS"] != nil && Int(n*2)==1 { print("PID",p,g); fflush(stdout) }
 if Int(n*2)%(n<16 ? 1:10)==0 { w.evaluateJavaScript("(window.LOG&&LOG.run&&LOG.run.phase||'')+' '+((window.LOG&&LOG.run&&LOG.run.steps||[]).slice(-1)[0]||'')"){r,_ in print(l,r ?? "");fflush(stdout)} }
 if n>secs { print("top of sum",Int(top)); let s=WKSnapshotConfiguration(); w.takeSnapshot(with:s){i,_ in if let i=i,let q=NSBitmapImageRep(data:i.tiffRepresentation!){try? q.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:A[3]))}; exit(0)}; DispatchQueue.main.asyncAfter(deadline:.now()+5){exit(0)} } }
app.run()
