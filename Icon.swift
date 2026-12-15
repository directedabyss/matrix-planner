import Cocoa
let r=NSRect(x:0,y:0,width:1024,height:1024)
let image=NSImage(size:r.size)
image.lockFocus()
let box=NSBezierPath(roundedRect:r.insetBy(dx:55,dy:55),xRadius:205,yRadius:205)
NSGradient(starting:NSColor(red:0.02,green:0.23,blue:0.13,alpha:1),ending:NSColor(red:0.01,green:0.04,blue:0.03,alpha:1))!.draw(in:box,angle:270)
NSColor(red:0.35,green:1,blue:0.63,alpha:1).setStroke()
let shadow=NSShadow();shadow.shadowBlurRadius=40;shadow.shadowColor = .systemGreen;shadow.set()
for i in 0...2 {
 let p=NSBezierPath(),y=CGFloat(663-i*150)
 p.move(to:NSPoint(x:210,y:y));p.line(to:NSPoint(x:512,y:y-150));p.line(to:NSPoint(x:814,y:y))
 if i==0{p.line(to:NSPoint(x:512,y:y+150));p.close()}
 p.lineWidth=53;p.lineJoinStyle = .round;p.lineCapStyle = .round;p.stroke()
}
image.unlockFocus()
try NSBitmapImageRep(data:image.tiffRepresentation!)!.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"build/icon.png"))
