import re
s=open('index.html',encoding='utf-8').read()
style=re.search(r'<style>(.*?)</style>',s,re.S).group(1)
body=re.search(r'<body>(.*?)</body>',s,re.S).group(1)
data=open('data.js',encoding='utf-8').read()
assert '<script src="data.js"></script>' in body
body=body.replace('<script src="data.js"></script>','<script>\n'+data+'</script>')
style=style.replace('.top{position:sticky;top:0;','.top{position:sticky;top:env(safe-area-inset-top,0px);')
style+='\n.demo{background:var(--ink);color:var(--paper);text-align:center;font-size:14px;font-weight:400;padding:8px var(--g)}\n'
banner='<div class="demo" dir="auto">דוגמת עיצוב לאישור. זה לא אתר פעיל: אי אפשר להזמין או לשלם כאן. Design preview only, not a live store.</div>\n'
link=re.search(r'<link href="https://fonts.googleapis.com/css2[^>]+>',s).group(0)
hd='<title>Bisquebox Store Preview</title>\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'+link+'\n'
open('bisquebox-preview.html','w',encoding='utf-8',newline='').write(hd+'<style>'+style+'</style>\n<div id="root" dir="rtl" lang="he">\n'+banner+body+'\n</div>\n')
print('built')
