"""Verify the shipped original character atlases in real browsers.
Run normally for contract, pixel and game checks. --export regenerates ONLY the ten
character PNGs from their synchronous 1:1 masters in sprites.js (Chromium + Pillow).
"""
import argparse
import base64
import io

from PIL import Image
from playwright.sync_api import sync_playwright
from playtest_smoke import ROOT, click, req, site, title, tracking, wait_world

OUT = ROOT / "media" / "sprites" / "characters"
SEASONS = ("winter", "spring", "summer", "autumn")
DIRECTIONS = ("down", "left", "right", "up")
MASTERS = [(f"{who}_{s}_32.png", 6, 4)
           for who in ("denis", "dasha") for s in SEASONS] + [
               ("twix_32.png", 8, 4), ("portraits_32.png", 4, 3)]
CAPTURE = """() => {
  const S=Sprites, files={}, dirs=['down','left','right','up'];
  const emit=(key,cols,rows,fn)=>{
    const c=document.createElement('canvas');c.width=32*cols;c.height=32*rows;
    const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
      const a=fn(x,y); if(a.width!==32||a.height!==32)throw Error(key+' tile contract');
      g.drawImage(a,x*32,y*32);
    }
    files[key]=c.toDataURL('image/png').split(',')[1];
  };
  for(const id of ['denis','dasha']) for(const s of S.seasons)
    emit(id+'_'+s+'_32.png',6,4,(x,y)=>S.tile(id,s,dirs[y],[0,1,2,3,'blink','smile'][x]));
  emit('twix_32.png',8,4,(x,y)=>S.tile('twix','winter',dirs[y],[0,1,2,3,'blink','sit','tail','pet'][x]));
  emit('portraits_32.png',4,3,(x,y)=>S.portrait(['denis','dasha','twix'][y],S.seasons[x]));
  return files;
}"""
WATCH = """(() => {
  window.__spriteCrops=new Set();
  const prop=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src'), queue=[];
  Object.defineProperty(HTMLImageElement.prototype,'src',{...prop,set(value){
    if(String(value).includes('/media/sprites/characters/'))queue.push([this,value]);
    else prop.set.call(this,value);
  }});
  window.__releaseSpriteRequests=()=>{
    Object.defineProperty(HTMLImageElement.prototype,'src',prop);
    for(const [img,value] of queue)prop.set.call(img,value);
    return queue.length;
  };
  const original=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(src,...rest){
    if(src instanceof HTMLImageElement && src.src.includes('/media/sprites/characters/') && rest.length===8)
      window.__spriteCrops.add(src.src.split('/').pop()+':'+rest[0]+':'+rest[1]);
    return original.call(this,src,...rest);
  };
})();"""


def capture(page):
    return {f: Image.open(io.BytesIO(base64.b64decode(raw))).convert("RGBA")
            for f, raw in page.evaluate(CAPTURE).items()}


def cut(image, x, y):
    return image.crop((x*32, y*32, (x+1)*32, (y+1)*32))


def same(a, b):
    return a.size == b.size and a.tobytes() == b.tobytes()


def connected(image):
    alpha = image.getchannel("A")
    pts = {(x, y) for y in range(32) for x in range(32) if alpha.getpixel((x, y))}
    remain = set(pts)
    groups = []
    while remain:
        stack = [remain.pop()]
        group = set(stack)
        while stack:
            x, y = stack.pop()
            for a in range(x-1, x+2):
                for b in range(y-1, y+2):
                    q = (a, b)
                    if q in remain:
                        remain.remove(q)
                        group.add(q)
                        stack.append(q)
        groups.append(group)
    return sorted(groups, key=len, reverse=True)


def audit(arts):
    stats = {}
    for name, cols, rows in MASTERS:
        image = arts[name]
        req(image.size == (cols*32, rows*32), (name, image.size))
        hist = image.getchannel("A").histogram()
        req(hist[0] and hist[255] and not any(hist[1:255]), (name, "binary alpha"))
        heights, widths = [], []
        for y in range(rows):
            cells = [cut(image, x, y) for x in range(cols)]
            if name != "portraits_32.png":
                req(len({c.tobytes() for c in cells[:4]}) == 4, (name, "stride phases", y))
                if y==1:
                    for x, c in enumerate(cells):
                        req(same(c.transpose(Image.Transpose.FLIP_LEFT_RIGHT),cut(image,x,2)),
                            (name, "profile mirror",x))
                if y==0:
                    req(not same(cells[4], cells[0]), (name, "blink"))
                    if name.startswith("twix"):
                        req(len({c.tobytes() for c in cells[5:8]})==3,(name,"sit/wag/pet"))
            for x, c in enumerate(cells):
                groups = connected(c)
                req(len(groups) == 1, (name, x, y, "detached clusters",
                                      [sorted(g)[:8] for g in groups[1:]]))
                box = c.getchannel("A").getbbox()
                if name != "portraits_32.png":
                    req(0 < box[0] and box[2] < 32 and box[3]==31, (name,x,y,"feet",box))
                    req(sum(c.getpixel((xx,30))[3]==255 for xx in range(32))>=3,
                        (name,x,y,"unsupported sole"))
                    height = box[3]-box[1]
                    limit = (14,16) if name.startswith("twix") else (
                        (25,26) if name.startswith("dasha") else (29,30))
                    req(limit[0] <= height <= limit[1],(name,x,y,"height",height))
                    heights.append(height); widths.append(box[2]-box[0])
        if heights: stats[name] = (min(heights),max(heights),min(widths),max(widths))
    for who in ("denis","dasha"):
        art = [arts[f"{who}_{s}_32.png"] for s in SEASONS]
        req(len({cut(a,0,0).tobytes() for a in art})==4,(who,"wardrobe"))
        # Neutral expression and haircut stay on the same grid in every season.
        face_box=(11,9,21,14) if who=="denis" else (11,13,21,17)
        faces=[cut(a,0,0).crop(face_box) for a in art]
        req(all(same(faces[0],x) for x in faces[1:]),(who,"face changed"))
    for s in SEASONS:
        den=cut(arts[f"denis_{s}_32.png"],0,0)
        das=cut(arts[f"dasha_{s}_32.png"],0,0)
        bw=lambda im: im.getchannel("A").getbbox()[2]-im.getchannel("A").getbbox()[0]
        req(bw(den)>bw(das),(s,"build",bw(den),bw(das)))
    pr=arts["portraits_32.png"]
    for row in (0,1):
        req(len({cut(pr,s,row).tobytes() for s in range(4)})==4,("portrait wardrobe",row))
    req(len({cut(pr,s,2).tobytes() for s in range(4)})==1,"cat portrait consistency")
    for x in range(4):
        den, das = cut(pr,x,0),cut(pr,x,1)
        for img, colors in [(den,["63b2e2","798998","d5dfe0"]),(das,["97a265","e4b768","fff0bc"])]:
            pixels={color for _,color in img.getcolors(1024)}
            req(all((*bytes.fromhex(k),255) in pixels for k in colors),("portrait details",x,colors))
    return stats


def browser_pass(pw, engine, base, label, mobile, export):
    opts = dict(viewport={"width":1920,"height":1080}, device_scale_factor=1)
    if mobile:
        opts=dict(pw.devices["iPhone 13"])
        opts.pop("default_browser_type",None)
        opts.update(viewport={"width":844,"height":390},screen={"width":844,"height":390},
                    device_scale_factor=3, is_mobile=True,has_touch=True)
    with engine.launch() as browser:
        ctx=browser.new_context(**opts)
        ctx.add_init_script(WATCH)
        p=ctx.new_page()
        issues=tracking(p)
        # WATCH postpones only these ten image src assignments until all fallback cells are read.
        p.goto(base,wait_until="domcontentloaded")
        title(p)
        before=capture(p)
        p.evaluate("window.__earlyCell=Sprites.tile('denis','winter','down',0)")
        if export:
            OUT.mkdir(parents=True,exist_ok=True)
            for name,_,_ in MASTERS:
                before[name].save(OUT/name,optimize=True)
            ctx.close()
            return
        stats=audit(before)
        for name,_,_ in MASTERS:
            with Image.open(OUT/name) as disk:
                req(same(before[name],disk.convert("RGBA")),("master drift",name))
        req(p.evaluate("__releaseSpriteRequests()")==len(MASTERS),"expected ten local atlas requests")
        expected=sum(cols*rows for _,cols,rows in MASTERS)
        p.wait_for_function("n=>window.__spriteCrops.size===n",arg=expected,timeout=20000)
        after=capture(p)
        req(all(same(before[f],after[f]) for f in before),"asynchronous swap changed pixels")
        req(p.evaluate("__earlyCell===Sprites.tile('denis','winter','down',0)"),"cached references")
        click(p,"start-game",mobile)
        skip_btn=p.get_by_role("button",name="Пропустить")
        try:
            skip_btn.wait_for(state="visible",timeout=3000)
            skip_btn.tap() if mobile else skip_btn.click()
        except Exception:
            pass
        wait_world(p)
        for season in ["spring","summer","autumn","winter"]:
            click(p,"wardrobe",mobile)
            req(p.evaluate("Game.snapshot().season")==season,("wardrobe",season))
        probes=p.evaluate("""() => {
          const g=document.createElement('canvas').getContext('2d'), draw=(id,options)=>{
            g.clearRect(0,0,g.canvas.width,g.canvas.height); Sprites.draw(g,id,16,31,options); return g.canvas.toDataURL();
          };
          const cat=a=>draw('twix',{direction:'right',...a});
          const a=cat({frame:1,timeMs:9000}),b=cat({frame:2,timeMs:9120});
          const sitting=cat({frame:0,timeMs:12000}),sitsEye=cat({pose:'sit'});
          const wag=cat({frame:0,timeMs:13460}),pet=cat({petted:true});
          const ring=draw('dasha',{frame:0,timeMs:500}),shine=draw('dasha',{frame:0,timeMs:500,ringGlow:true});
          return {stride:a!==b,autoSit:sitting===sitsEye,wag:wag!==sitting,
                  pet:pet!==sitting,ring:ring!==shine,
                  viewport:[innerWidth,innerHeight,devicePixelRatio],
                  actors:Game.snapshot().visibleActors.length};
        }""")
        req(all(probes[k] for k in ("stride","autoSit","wag","pet","ring")) and probes["actors"]==3,probes)
        req(probes["viewport"]==([844,390,3] if mobile else [1920,1080,1]),probes)
        req(not any(issues.values()),issues)
        print(f"PASS {label}: {expected} fallback cells = PNG crops after decode; "
              f"10 atlases, 4 wardrobes, 3 actors, blink/ring/cat sit/wag/pet, 0 browser errors. "
              f"World heights D={stats['denis_winter_32.png'][:2]} / "
              f"d={stats['dasha_winter_32.png'][:2]} / t={stats['twix_32.png'][:2]}.",flush=True)
        ctx.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--export",action="store_true")
    args=parser.parse_args()
    with site() as base,sync_playwright() as pw:
        browser_pass(pw,pw.chromium,base,"desktop Chromium",False,args.export)
        if args.export:
            print("Exported 9 original character sheets + one 12-cell portrait sheet.")
        else:
            browser_pass(pw,pw.webkit,base,"iPhone 13 WebKit emulation",True,False)
            browser_pass(pw,pw.chromium,base,"iPhone 13 Chromium touch emulation",True,False)


if __name__=="__main__":
    main()
