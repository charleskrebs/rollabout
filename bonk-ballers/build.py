# Rebuilds index.html from src/. Run in this folder: npm install, then python3 build.py
import subprocess,base64,sys
def f(n):return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
fonts="".join(f"@font-face{{font-family:{a};src:url(data:font/woff2;base64,{f(n)})}}" for a,n in(('Lilita','lilita-one'),('Bangers','bangers')))
base=open('src/base.css').read()
for key,title,out in(('bonk','Bonk Ballers','Bonk_Ballers'),):
    subprocess.run(['npx','esbuild',f'src/{key}.js','--bundle','--minify','--format=iife','--target=es2020',f'--outfile=node_modules/.tmp/{key}.js','--log-level=warning'],check=True)
    js=open(f'node_modules/.tmp/{key}.js').read().replace('</script','<\\/script')
    html=open(f'src/{key}.html').read()
    open('index.html','w').write(f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>{title}</title><style>{fonts}{base}\n{html.split("<!--BODY-->")[0]}</style></head><body>{html.split("<!--BODY-->")[1]}<div id="hurt"></div><div id="toast"></div><div id="screen"></div><script>{js}</script></body></html>')
    print(out,len(js)//1024,'KB')
