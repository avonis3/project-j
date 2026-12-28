import random
random.seed(7)
import sys
S=sys.argv[1]
FONT='https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,700,800&display=swap'

def skyline(y, w, lo, hi, cls, win, step=(54,110)):
    x=-20; out=[]; wins=[]
    while x<w+20:
        bw=random.randint(*step); h=random.randint(lo,hi)
        out.append(f'M{x} {y}V{y-h}H{x+bw}V{y}Z')
        r=random.random()
        if r<.3: out.append(f'M{x+bw//2-13} {y-h}v-9h26v9z')              # water tank
        elif r<.5: out.append(f'M{x+bw//2-1} {y-h}v-24h2v24z')
        if win:
            for wy in range(y-h+16, y-14, 24):
                for wx in range(x+12, x+bw-14, 20):
                    if random.random()<.34: wins.append(f'M{wx} {wy}h7v10h-7z')
        x+=bw
    s=f'<path class="{cls}" d="{"".join(out)}"/>'
    if wins: s+=f'<path class="win" d="{"".join(wins)}"/>'
    return s

KITESYM='''
  <symbol id="kite" viewBox="-50 -52 100 120" overflow="visible">
    <path d="M0 40L15 64H-15Z" fill="var(--k2)"/>
    <path d="M0-48L46 0L0 48L-46 0Z" fill="var(--k)"/><path d="M0-48L46 0L0 48Z" fill="var(--k2)"/>
    <path d="M0-48V48M-46 0Q0-40 46 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
  </symbol>
  <symbol id="jaykite" viewBox="-50 -52 100 120" overflow="visible">
    <path d="M0 40L15 64H-15Z" fill="#F0705F"/>
    <path d="M0-48L46 0L0 48L-46 0Z" fill="#FF9A86"/><path d="M0-48L46 0L0 48Z" fill="#FA8571"/>
    <path d="M-46 0Q0-46 46 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>
    <g class="eyes" fill="#241C4A"><ellipse cx="-11" cy="-2" rx="3.6" ry="5"/><ellipse cx="11" cy="-2" rx="3.6" ry="5"/></g>
    <path d="M-8 10Q0 19 8 10" fill="none" stroke="#241C4A" stroke-width="3" stroke-linecap="round"/>
    <circle cx="-20" cy="7" r="4.500" fill="#fff" fill-opacity=".45"/><circle cx="20" cy="7" r="4.500" fill="#fff" fill-opacity=".45"/>
  </symbol>
'''

SYMBOLS='''<svg width="0" height="0" class="defs" aria-hidden="true"><defs>
    <symbol id="jay" viewBox="-50 -50 100 100" overflow="visible"><circle r="46" fill="#241C4A"/><circle cx="8" cy="-19" r="9.500" fill="#FF9A86"/><path d="M8-3V13a11 11 0 0 1-22 0" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></symbol>
    <symbol id="case" viewBox="-50 -50 100 100" overflow="visible"><path d="M-16-22v-8a8 8 0 0 1 8-8H8a8 8 0 0 1 8 8v8" fill="none" stroke="var(--k2)" stroke-width="8"/><rect x="-44" y="-24" width="88" height="62" rx="14" fill="var(--k)"/><path d="M-44 2Q0 20 44 2V24a14 14 0 0 1-14 14H-30A14 14 0 0 1-44 24Z" fill="var(--k2)"/><rect x="-7" y="4" width="14" height="14" rx="4" fill="#fff"/></symbol>
    <symbol id="plane" viewBox="-50 -50 100 100" overflow="visible"><path d="M-46-4L46-40L10 40L-4 10Z" fill="#fff"/><path d="M46-40L-4 10L-10 36L8 18Z" fill="#D9D2F5"/><path d="M46-40L-4 10L10 40Z" fill="#F1EEFD"/></symbol>
<symbol id="cloud" viewBox="0 -16 200 84"><path d="M30 66a26 26 0 0 1 2-52 40 40 0 0 1 74-4 30 30 0 0 1 48 16 21 21 0 0 1 12 40Z" fill="#fff"/></symbol>
</defs></svg>'''

def person(x,y,s=1,cup=False):
    # Sitting on the terrace wall. One arm up, or holding a chai.
    arm='<path d="M-4-70Q-34-62-58-88" fill="none" stroke="#FFD27C" stroke-width="19" stroke-linecap="round"/><circle cx="-62" cy="-92" r="9" fill="#B9775A"/>'
    if cup: arm=f'<path d="M0-68Q-10-34-42-46" fill="none" stroke="#FFD27C" stroke-width="19" stroke-linecap="round"/>{chai(-54,-44)}<circle cx="-47" cy="-49" r="9" fill="#B9775A"/>'
    return f'''<g transform="translate({x} {y}) scale({s})">
      <path d="M-14-4Q-60-2-66 30L-70 74" fill="none" stroke="#3B4A8C" stroke-width="27" stroke-linecap="round"/>
      <path d="M-2-4Q-42 4-46 34L-48 82" fill="none" stroke="#4B5CA8" stroke-width="27" stroke-linecap="round"/>
      <path d="M-84 78q-8 0-9 12h34v-14z" fill="#fff"/><path d="M-62 86q-8 0-9 12h34v-14z" fill="#fff"/>
      <path d="M-24 6Q-34-50-14-84Q2-98 20-84Q36-52 30 8Z" fill="#FFC65C"/>
      <path d="M22-72Q46-40 44 0" fill="none" stroke="#F0AF3C" stroke-width="19" stroke-linecap="round"/><circle cx="44" cy="3" r="9" fill="#B9775A"/>
      <path d="M-2-104h16v26q-8 8-16 0z" fill="#A9684C"/>
      <circle cx="2" cy="-120" r="24" fill="#B9775A"/>
      <path d="M-14-136Q-8-154 12-151Q36-146 31-116Q28-100 16-98Q20-112 12-124Q-2-124-14-136Z" fill="#241C4A"/>
      <path d="M-13-121q4-4 8 0" fill="none" stroke="#241C4A" stroke-width="2.600" stroke-linecap="round"/>
      <path d="M-15-107q7 6 13 1" fill="none" stroke="#241C4A" stroke-width="2.600" stroke-linecap="round"/>
      {arm}
    </g>'''

def chai(x,y):
    return f'''<g transform="translate({x} {y})"><path d="M-12-34H12L8.500 0H-8.500Z" fill="#fff" fill-opacity=".55"/><path d="M-11-25H11L8 -2.500H-8Z" fill="#C9763F"/><path d="M-11-25H11L10.600-21H-10.600Z" fill="#E7A873"/><path d="M-5-24L-3.800-3M0-24V-3M5-24L3.800-3M-12-34H12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>
      <path class="steam" d="M-4-40q-6-8 0-15t0-15M5-40q-6-8 0-15t0-15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>'''

def plant(x,y):
    return f'<g transform="translate({x} {y})"><path d="M0-26Q-26-40-30-70Q-6-62 0-26Q2-70 24-84Q30-50 0-26" fill="#5DB39F"/><path d="M-17-28h34l-5 28h-24z" fill="#F98C79"/></g>'

def kite(hx,hy,x,y,size,k,k2,sag,delay,label='',lx=0,ly=0,jay=False,rot=0):
    mx,my=sag
    lab=''
    if label:
        w=len(label)*8.300+58
        lab=f'<g transform="translate({x+lx} {y+ly})"><rect width="{w:.0f}" height="42" rx="21" fill="#fff"/><circle cx="22" cy="21" r="10" fill="#D8F0E8"/><path d="M17.500 21.500l3.200 3.200 6-6.500" fill="none" stroke="#23806B" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/><text x="41" y="26.500" class="tagt">{label}</text></g>'
    return f'''<g class="fly" style="--k:{k};--k2:{k2};transform-origin:{hx}px {hy}px;animation-delay:-{delay}s"><path class="string" d="M{hx} {hy}Q{mx} {my} {x} {y}"/>
      <g transform="rotate({rot} {x} {y})"><use href="#{'jaykite' if jay else 'kite'}" x="{x-size/2}" y="{y-size*.62:.0f}" width="{size}" height="{size*1.2:.0f}"/></g>{lab}</g>'''

CORAL=('#FF9A86','#FA8571'); SUN=('#FFD27C','#FBBF55'); TEAL=('#86D3C4','#62BFAE'); VIO=('#B3A6F5','#9A8AEC'); PINK=('#FFB9D0','#F99DBC')

def kites_d():
    hx,hy=1116,668
    ks=''.join([
      kite(hx,hy,180,262,124,*VIO,(560,790),1,'Job found',-78,96,rot=-14),
      kite(hx,hy,330,590,84,*TEAL,(700,760),4,rot=-20),
      kite(hx,hy,1236,250,138,*CORAL,(1236,470),2.5,'Form filled',-72,104,jay=True,rot=8),
      kite(hx,hy,96,612,64,*PINK,(560,840),3,rot=-24),
      kite(hx,hy,1352,470,78,*SUN,(1262,600),5,rot=18),
      kite(hx,hy,1404,150,58,*PINK,(1340,440),6,rot=16),
    ])
    return f'''<svg class="scene scene--d" viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <circle class="sun" cx="430" cy="742" r="92"/>
    <use href="#cloud" x="70" y="430" width="230" height="80" opacity=".5" class="drift"/><use href="#cloud" x="1130" y="90" width="260" height="92" opacity=".5" class="drift drift--b"/><use href="#cloud" x="610" y="640" width="190" height="66" opacity=".45" class="drift"/>
    {skyline(902,1440,90,170,'far',False)}{skyline(902,1440,46,120,'mid',True)}
    {ks}
    <path d="M880 790H1440V900H880Z" fill="#6E62B5"/><path d="M864 770H1440V796H864Z" fill="#8A7ED0"/>
    <g fill="#5F54A3"><path d="M930 816h40v84h-40zM1010 816h40v84h-40zM1090 816h40v84h-40zM1170 816h40v84h-40zM1250 816h40v84h-40zM1330 816h40v84h-40z"/></g>
    {plant(1370,770)}{plant(920,770)}{chai(1258,770)}{person(1180,762)}
  </svg>'''

def kites_m():
    hx,hy=258,621
    ks=''.join([
      kite(hx,hy,316,428,82,*CORAL,(300,540),2.5,'Form filled',-104,58,jay=True,rot=10),
      kite(hx,hy,66,446,66,*VIO,(150,640),1,'Job found',-38,50,rot=-16),
      kite(hx,hy,184,410,36,*SUN,(210,540),4,rot=-8),
      kite(hx,hy,30,592,38,*TEAL,(140,680),3,rot=-22),
    ])
    return f'''<svg class="scene scene--m" viewBox="0 0 390 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle class="sun" cx="98" cy="668" r="46"/><use href="#cloud" x="96" y="360" width="100" height="36" opacity=".5" class="drift"/>
    {skyline(762,390,60,110,'far',False,(34,60))}{skyline(762,390,30,74,'mid',True,(38,66))}
    {ks}
    <path d="M150 694H390V760H150Z" fill="#6E62B5"/><path d="M142 682H390V698H142Z" fill="#8A7ED0"/>
    <g fill="#5F54A3"><path d="M176 710h24v50h-24zM224 710h24v50h-24zM272 710h24v50h-24zM320 710h24v50h-24zM368 710h24v50h-24z"/></g>
    <g transform="translate(362 682) scale(.6)">{plant(0,0)}</g><g transform="translate(336 682) scale(.62)">{chai(0,0)}</g>{person(296,678,.6)}
  </svg>'''

TK='<path d="M-6 .5l4 4 8-8.500" fill="none" stroke="#23806B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
ROWS=[('Job found','Data Analyst, Pune',VIO,'<path d="M-6-7V-9.500a2 2 0 0 1 2-2H4a2 2 0 0 1 2 2V-7M-12-7H12V10H-12zM-12 0H12" fill="none" stroke="#241C4A" stroke-width="2.400" stroke-linejoin="round"/>'),
      ('Form filled','No typing for you',TEAL,'<path d="M-9-12H4L10-6V12H-9zM-4-2H5M-4 4H5" fill="none" stroke="#241C4A" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'),
      ('Sent to HR','Checked by a person',SUN,'<path d="M-12-1L12-11L4 12L-1 3zM-1 3L12-11" fill="none" stroke="#241C4A" stroke-width="2.400" stroke-linejoin="round"/>'),
      ('Ready for HR','Your answers, written',PINK,'<path d="M-9-11h5l3 7-3.500 2.500a12 12 0 0 0 6 6L4 1l7 3v5q-1 3-4 3Q-10 9-12-8q0-3 3-3z" fill="none" stroke="#241C4A" stroke-width="2.400" stroke-linejoin="round"/>')]
def phone(x,y,h,rows,s=1,top=122,step=98,rh=86,hy=48):
    # J at work: four jobs done for you, ticked one by one. The bottom sits behind the terrace wall.
    out=''
    for i,(t,u,k,ic) in enumerate(ROWS[:rows]):
        yy=top+i*step; m=yy+rh/2
        out+=f'''<g><rect x="18" y="{yy}" width="304" height="{rh}" rx="24" fill="#fff"/><rect x="32" y="{m-25}" width="50" height="50" rx="16" fill="{k[0]}"/><g transform="translate(57 {m})">{ic}</g><text x="98" y="{m-4}" class="pt">{t}</text><text x="98" y="{m+19}" class="ps">{u}</text><g transform="translate(296 {m})" ><circle r="12" fill="none" stroke="#C8C3E4" stroke-width="2"/><g class="tk tk{i}"><circle r="14" fill="#CFEDE4"/>{TK}</g></g></g>'''
    return f'''<g transform="translate({x} {y}) scale({s})"><rect x="-9" y="-9" width="358" height="{h+60}" rx="58" fill="#241C4A"/><rect width="340" height="{h+42}" rx="50" fill="#EFEBFD"/><rect x="126" y="13" width="88" height="20" rx="10" fill="#241C4A"/>
      <use href="#jay" x="24" y="{hy}" width="54" height="54"/><text x="92" y="{hy+35}" class="ph">J is on it</text>{out}</g>'''

def terrace_d(x=880): 
    bars=''.join(f'M{b} 816h40v84h-40z' for b in range(x+50,1440,80))
    return f'<path d="M{x} 790H1440V900H{x}Z" fill="#6E62B5"/><path d="M{x-16} 770H1440V796H{x-16}Z" fill="#8A7ED0"/><path d="{bars}" fill="#5F54A3"/>'
def terrace_m(x=0):
    bars=''.join(f'M{b} 710h24v50h-24z' for b in range(x+26,390,48))
    return f'<path d="M{x} 694H390V760H{x}Z" fill="#6E62B5"/><path d="M{x-8} 682H390V698H{x-8}Z" fill="#8A7ED0"/><path d="{bars}" fill="#5F54A3"/>'
def back_d(sun=430,cloud=True):
    return f'''<circle class="sun" cx="{sun}" cy="742" r="92"/>{'<use href="#cloud" x="70" y="430" width="230" height="80" opacity=".5" class="drift"/>' if cloud else ''}<use href="#cloud" x="1130" y="90" width="260" height="92" opacity=".5" class="drift drift--b"/><use href="#cloud" x="610" y="560" width="190" height="66" opacity=".45" class="drift"/>
    {skyline(902,1440,90,170,'far',False)}{skyline(902,1440,46,120,'mid',True)}'''
def back_m():
    return f'''<circle class="sun" cx="62" cy="640" r="46"/>{skyline(762,390,60,110,'far',False,(34,60))}{skyline(762,390,30,74,'mid',True,(38,66))}'''

def phone_d():
    return f'''<svg class="scene scene--d" viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">{back_d(560,False)}
    {phone(1010,232,560,4)}{terrace_d(800)}{plant(1400,770)}{person(930,762,1.12,True)}</svg>'''
def phone_m():
    return f'''<svg class="scene scene--m" viewBox="0 0 390 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{back_m()}
    {phone(112,384,410,4,.7,106,80,72,42)}{terrace_m()}{person(80,678,.62,True)}</svg>'''

# Picture 2: your forms leave as paper planes and land at offices.
def tag(x,y,label,tick=True):
    w=len(label)*8.300+(58 if tick else 34)
    t=f'<g transform="translate(22 21)"><circle r="10" fill="#D8F0E8"/><g transform="scale(.8)">{TK}</g></g>' if tick else ''
    return f'<g transform="translate({x} {y})"><rect width="{w:.0f}" height="42" rx="21" fill="#fff"/>{t}<text x="{41 if tick else 17}" y="26.500" class="tagt">{label}</text></g>'
def office(x,top,w,k,base=902):
    win=''.join(f'M{a} {b}h16v20h-16z' for b in range(top+76,base-90,42) for a in range(x+20,x+w-24,34))
    return f'<path d="M{x} {base}V{top}H{x+w}V{base}Z" fill="{k[1]}"/><path d="M{x} {top}h{w}v14h-{w}z" fill="{k[0]}"/><path d="{win}" fill="#FFF3DC"/><rect x="{x+w/2-34}" y="{top+26}" width="68" height="34" rx="10" fill="#fff"/><text x="{x+w/2}" y="{top+50}" text-anchor="middle" class="tagt">HR</text>'
def flight(d,dur,delay,size=58): return f'<path d="{d}" class="trail"/><g class="pl" style="offset-path:path(\'{d}\');animation-duration:{dur}s;animation-delay:-{delay}s"><use href="#plane" x="{-size/2}" y="{-size/2}" width="{size}" height="{size}"/></g>'
def planes_d():
    return f'''<svg class="scene scene--d" viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">{back_d(700)}
    {office(70,520,150,VIO)}{office(262,600,130,CORAL)}{office(436,660,120,TEAL)}
    {flight('M1080 640C900 540 420 470 160 540',9,2,70)}{flight('M1080 640C940 580 560 540 330 618',8,5)}{flight('M1080 640C980 600 700 600 500 676',7,1,50)}
    {terrace_d()}{plant(1370,770)}{plant(920,770)}{person(1250,762,1,True)}<use href="#jay" x="1036" y="596" width="92" height="92"/>{tag(990,528,'J fills the form')}{tag(434,592,'Sent to HR')}</svg>'''
def planes_m():
    return f'''<svg class="scene scene--m" viewBox="0 0 390 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{back_m()}
    {office(34,512,88,VIO,762)}
    {flight('M214 612C190 480 110 430 66 520',8,2,40)}{flight('M214 612C180 540 130 530 76 580',7,5,30)}
    {terrace_m(150)}<g transform="translate(362 682) scale(.6)">{plant(0,0)}</g>{person(310,678,.6,True)}<use href="#jay" x="186" y="596" width="56" height="56"/><g transform="translate(188 540) scale(.88)">{tag(0,0,'J fills the form')}</g><g transform="translate(34 440) scale(.88)">{tag(0,0,'Sent to HR')}</g></svg>'''

def av(l,k): return f'<span class="av" style="--k:{k[0]};--k2:{k[1]}"><b>{l}</b></span>'
TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'

found=''.join(f'<li style="--i:{i}">{av(l,k)}<div><strong>{t}</strong><span>{u}</span></div><em>{TICK}</em></li>' for i,(l,k,t,u) in enumerate([('K',VIO,'Data Analyst','Pune, ₹6 to 9 LPA'),('B',TEAL,'MIS Analyst','Remote, ₹5 to 7 LPA'),('G',SUN,'Business Analyst','Mumbai, ₹7 to 10 LPA')]))
body=f'''<body class="home">
  <a class="skip" href="#main">Skip to content</a>
  {SYMBOLS}
  <main id="main">
  <section class="hero" data-pic="phone">
    <header class="nav"><a class="logo" href="index.html" aria-label="J. home" translate="no">LOGO</a><a href="#day">How it works</a><a href="#plans">Plans</a><a href="login.html" class="nav__in" data-in="My jobs">Log in</a></header>
    <div class="pic" id="pic">{phone_d()}{phone_m()}</div>
    <div class="hero__t">
      <h1>Job hunting is a job. We’ll do it for you.</h1>
      <a class="btn btn--go btn--lg" href="#who" data-in="Open my jobs">Get started</a>
    </div>
  </section>

  <section class="who" id="who"><div class="wrap">
    <h2>Where are you right now?</h2>
    <div class="who__g">
      <article class="wc wc--a"><span class="wc__tag">Student or fresher</span><svg viewBox="0 0 300 200" aria-hidden="true"><path d="M84 200v-8a46 46 0 0 1 46-46h40a46 46 0 0 1 46 46v8z" fill="#5848B4"/><path d="M134 128h32v22a16 16 0 0 1-32 0z" fill="#8F5A40"/><rect x="117" y="62" width="66" height="78" rx="33" fill="#A9694A"/><path d="M116 62v18q34 18 68 0V62z" fill="#3A3070"/><path d="M150 24l66 26-66 26-66-26z" fill="#241C4A"/><path d="M208 53v34" stroke="#FFC65C" stroke-width="5" stroke-linecap="round"/><circle cx="208" cy="92" r="7" fill="#FFC65C"/></svg>
        <h3>I want my first job</h3><p>You’re studying, or just finished.</p><div class="wc__b"><a class="btn" href="onboarding.html?stage=student">Still studying</a><a class="btn" href="onboarding.html?stage=fresher">Finished</a></div></article>
      <article class="wc wc--b"><span class="wc__tag">Career break</span><svg viewBox="0 0 300 200" aria-hidden="true"><g style="--k:#fff;--k2:#FFE6DF"><use href="#case" x="62" y="26" width="150" height="150"/></g><path d="M206 138l34 36" stroke="#241C4A" stroke-width="14" stroke-linecap="round"/><circle cx="180" cy="110" r="42" fill="#FFF6F0" fill-opacity=".9" stroke="#241C4A" stroke-width="9"/><path d="M162 111l12 12 24-26" fill="none" stroke="#1F7461" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <h3>I don’t have a job now</h3><p>You’ve worked before and need a new one.</p><div class="wc__b"><a class="btn" href="onboarding.html?stage=notworking">Find me a job</a></div></article>
      <article class="wc wc--c"><span class="wc__tag">Working now</span><svg viewBox="0 0 300 200" aria-hidden="true"><path d="M30 200V152H140V104H270V200Z" fill="#8FCFC0"/><g style="--k:#fff;--k2:#DDF3ED"><use href="#case" x="46" y="82" width="78" height="78"/></g><g style="--k:{SUN[0]};--k2:{SUN[1]}"><use href="#case" x="146" y="-6" width="118" height="118"/></g><path d="M96 76Q104 40 136 36M122 26l15 10-11 14" fill="none" stroke="#241C4A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <h3>I have a job, I want better</h3><p>Tell us your company and we’ll never apply there.</p><div class="wc__b"><a class="btn" href="onboarding.html?stage=working">Find me a better job</a></div></article>
    </div>
  </div></section>

  <section class="day" id="day">
    <div class="day__path" aria-hidden="true"><svg id="path" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 0C50 5 52 8 51.500 14S48 26 48.500 34S52 48 51.500 58S48 72 48.500 82S50 94 50 100" vector-effect="non-scaling-stroke"/></svg><svg id="follow" viewBox="-50 -50 100 100"><use href="#jay" x="-50" y="-50" width="100" height="100"/></svg></div>
    <div class="wrap">
      <h2>Your day with J</h2>
      <div class="tog" role="group" aria-label="Choose a plan to see its day"><button type="button" data-tog="assist" aria-pressed="false"><b>Assist</b> ₹499 a month</button><button type="button" data-tog="autopilot" aria-pressed="true"><b>Autopilot</b> ₹2,499 a month</button></div>
      <p class="tog__p" id="togP" aria-live="polite">J picks and applies. You relax.</p>
      <div class="beat" data-for="autopilot"><div class="beat__t"><time>8 am</time><h3>J finds your jobs</h3><p>It picks the ones that match your answers.</p></div>
        <ul class="found" aria-hidden="true">{found}</ul></div>
      <div class="beat" data-for="assist" hidden><div class="beat__t"><time>8 am</time><h3>You say yes or no</h3><p>Your best jobs are ready before your chai is.</p></div>
        <div class="deck" id="deck" aria-live="polite">
          <div class="pick" data-pick>{av('K',VIO)}<div><strong>Data Analyst</strong><span>Pune, ₹6 to 9 LPA</span></div><button type="button" class="yn" data-no aria-label="No to Data Analyst, Pune">No</button><button type="button" class="yn yn--y" data-yes aria-label="Yes to Data Analyst, Pune">Yes</button></div>
          <div class="pick" data-pick>{av('B',TEAL)}<div><strong>MIS Analyst</strong><span>Remote, ₹5 to 7 LPA</span></div><button type="button" class="yn" data-no aria-label="No to MIS Analyst">No</button><button type="button" class="yn yn--y" data-yes aria-label="Yes to MIS Analyst">Yes</button></div>
          <div class="pick" data-pick>{av('G',SUN)}<div><strong>Business Analyst</strong><span>Mumbai, ₹7 to 10 LPA</span></div><button type="button" class="yn" data-no aria-label="No to Business Analyst">No</button><button type="button" class="yn yn--y" data-yes aria-label="Yes to Business Analyst">Yes</button></div>
          <div class="deck__end" hidden><svg class="jay" viewBox="-50 -50 100 100" aria-hidden="true"><use href="#jay" x="-50" y="-50" width="100" height="100"/></svg><p><strong data-end></strong><button type="button" class="link" data-again>Play again</button></p></div>
        </div></div>
      <div class="beat beat--r"><div class="beat__t"><time>11 am</time><h3>We change your resume and apply</h3><p>A person checks each one before it goes.</p></div>
        <div class="form" aria-hidden="true"><i class="ty" style="--d:0"><b>Full name</b><u>Asha Rao</u></i><i class="ty" style="--d:1"><b>Experience</b><u>3 years</u></i><i class="ty" style="--d:2"><b>Can join in</b><u>1 month</u></i><i class="ty" style="--d:3"><b>Resume</b><u>Asha-Rao.pdf</u></i><em>Checked and sent {TICK}</em></div></div>
      <div class="beat"><div class="beat__t"><time>5 pm</time><h3>When HR calls, you’re ready</h3><p>Your answers are on the screen.</p></div>
        <div class="phone2"><p class="call__who"><span class="ring">{av('K',VIO)}</span>HR, Data Analyst</p><p class="bub bub--hr">When can you join?</p><p class="bub bub--you">In 1 month.</p><p class="bub bub--hr">What salary do you expect?</p><p class="bub bub--you">₹8 to 9 LPA.</p></div></div>
      <div class="beat beat--r beat--night"><div class="beat__t"><time>9 pm</time><h3>See it all in one place</h3><p>No more “where did I apply?”</p></div>
        <div><ul class="track"><li>{av('K',VIO)}<strong>Data Analyst</strong><span class="st st--a">HR called</span></li><li>{av('B',TEAL)}<strong>MIS Analyst</strong><span class="st">Sent</span></li><li>{av('G',SUN)}<strong>Business Analyst</strong><span class="st">Sent</span></li></ul><p class="day__note">Example day. Calls depend on the employer.</p></div></div>
    </div>
  </section>

  <section class="plansec" id="plans"><div class="wrap">
    <h2>We apply. You pick up the HR calls.</h2>
    <div class="plans">
      <article class="plan"><h3>Free</h3><p class="plan__price"><b>₹0</b></p><p class="plan__what">5 jobs every week, here and on your email. You apply.</p><a class="btn btn--ghost" href="onboarding.html?plan=free" data-in="Open my jobs">Start free</a></article>
      <article class="plan"><h3>Assist</h3><p class="plan__price"><b>₹499</b> a month</p><p class="plan__what">30 to 40 jobs every week. You say yes or no. On yes, we change your resume and apply.</p><a class="btn btn--ghost" href="onboarding.html?plan=assist" data-plan="assist">Start with Assist</a></article>
      <article class="plan plan--top"><h3>Autopilot</h3><p class="plan__price"><b>₹2,499</b> a month</p><p class="plan__what">We pick, change your resume and apply. You just tell us if HR calls.</p><a class="btn btn--go" href="onboarding.html?plan=autopilot" data-plan="autopilot">Start with Autopilot</a></article>
    </div>
  </div></section>

  <section class="dawn"><div class="wrap two">
    <h2>Good to know</h2>
    <div class="faq">
      <details><summary>Will I surely get a job?</summary><p>Nobody honest can promise that. We make sure you apply to the right ones, properly.</p></details>
      <details><summary>Do I pay a company or agent?</summary><p>Never. Real employers don’t ask for money.</p></details>
      <details><summary>Can I stop a job on Autopilot?</summary><p>Yes. Tap Stop while a job is being checked, or pause Autopilot any time.</p></details>
      <details><summary>Will my company find out?</summary><p>Tell us where you work and we hide its jobs. We never apply there.</p></details>
      <details><summary>Will you add false things to my resume?</summary><p>No. We only use what you tell us.</p></details>
      <details><summary>What do you do with my number?</summary><p>We use it to log you in and send updates. We don’t sell it, and you can delete your account any time.</p></details>
    </div>
  </div>
  <div class="end"><svg class="end__k" viewBox="-50 -50 100 100" aria-hidden="true"><use href="#jay" x="-50" y="-50" width="100" height="100"/></svg><h2>Hand it over</h2><a class="btn btn--go btn--lg" href="#who" data-in="Open my jobs">Get started</a><p>About 5 minutes. See your score before you log in.</p>
    <svg class="end__sky" viewBox="0 0 1440 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{skyline(192,1440,70,150,'far',False)}{skyline(192,1440,36,104,'mid',True)}</svg></div>
  </section>
  </main>
  <footer class="foot"><div class="wrap foot__in"><a href="legal.html#privacy">Privacy</a><a href="legal.html#terms">Terms</a><a href="legal.html#refunds">Refunds</a><p>© 2026 J. Made in India.</p></div></footer>
  <div class="toast" id="toast" role="status"></div>
  <script src="api.js"></script>
  <script src="jay.js"></script>
  <script src="landing.js"></script>
</body>
</html>
'''
LOGO='<svg viewBox="0 0 40 60" aria-hidden="true"><circle cx="26" cy="13" r="11.500" fill="#FF8B75"/><path d="M26 28V43a9.500 9.500 0 0 1-19 0" fill="none" stroke="currentColor" stroke-width="7.500" stroke-linecap="round"/></svg>'
body=body.replace('LOGO',LOGO).replace('to see your jobs count','to see your result')
s=open(S+'index.html').read()
import re
head=s[:s.index('<body')]
head=re.sub(r'https://(fonts\.googleapis|api\.fontshare)\.com/[^"]*(css2?|v2/css)[^"]*',FONT.replace('&','&amp;'),head)
head=re.sub(r'<title>.*?</title>','<title>J. We do your job hunt</title>',head)
head=re.sub(r'content="#[0-9A-Fa-f]{6}"','content="#BFD0F8"',head)
DESC='We find jobs that fit, fill the forms and get you ready for HR calls. Free to start.'
head=re.sub(r'name="description" content="[^"]*"',f'name="description" content="{DESC}"',head)
head=re.sub(r'og:title" content="[^"]*"','og:title" content="Job hunting is a job. We’ll do it for you."',head)
head=re.sub(r'og:description" content="[^"]*"',f'og:description" content="{DESC}"',head)
head=re.sub(r'  <link rel="preconnect" href="https://fonts\.g[^>]*>\n','',head)
if 'home.css' not in head: head=head.replace('</head>','  <link rel="stylesheet" href="home.css">\n</head>')
G='<link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&amp;display=swap" rel="stylesheet">'
if 'general-sans' not in head: head=head.replace('  <link rel="stylesheet" href="styles.css">','  '+G+'\n  <link rel="stylesheet" href="styles.css">')
_c=re.findall(r'  <link href="[^"]*cabinet-grotesk[^>]*>\n',head)
for _x in _c[1:]: head=head.replace(_x,'',1)
open(S+'index.html','w').write(head+body)
