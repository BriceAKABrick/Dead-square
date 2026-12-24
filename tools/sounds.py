# Cuts, layers and masters the CC0 recordings into src/data/sounds.js. Every source is listed in CREDITS below.
# The source recordings are not in this repo. Set SOUND_SRC to a folder holding clones of blkpanfa/sidekick-sounds,
# mrellcrane/smokeem, gboutte/gungame and yusefmustafa/iso-sniper (all from GitHub). Needs ffmpeg and numpy. Run from tools/.
import subprocess,numpy as np,base64,json,os
ROOT=os.environ.get('SOUND_SRC','.');SR=44100;G=ROOT+'/blkpanfa/sidekick-sounds/gun/';S=ROOT+'/mrellcrane/smokeem/src/audio/samples/';Z=ROOT+'/yusefmustafa/iso-sniper/src/assets/sfx/zombie/';M=ROOT+'/gboutte/gungame/src/client/assets/sounds/weapons/'
def load(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(b,np.float32).astype(np.float64)
def filt(x,af):
    p=subprocess.run(['ffmpeg','-v','error','-f','f64le','-ar',str(SR),'-ac','1','-i','-','-af',af,'-f','f64le','-'],input=x.tobytes(),capture_output=True,check=True).stdout
    return np.frombuffer(p,np.float64)
def onset(x,k=.18):
    i=np.argmax(np.abs(x)>np.abs(x).max()*k);return max(0,i-int(.0015*SR))
def cut(x,L,fade=.35):
    x=x[onset(x):];x=x[:int(L*SR)];x=np.pad(x,(0,max(0,int(L*SR)-len(x))));n=int(L*SR*fade);x[-n:]*=np.linspace(1,0,n)**2;return x
def shot(near,mid,L,drive=2.2,tail=.8,low=5):
    a=cut(load(G+near+'.flac'),L);a/=np.abs(a).max();b=cut(load(G+mid+'.flac'),L);b/=np.abs(b).max()
    x=a+np.pad(b,(int(.004*SR),0))[:len(a)]*tail
    x=filt(x,f'highpass=f=38,bass=g={low}:f=95:width_type=q:w=0.7,treble=g=2:f=6500')
    x=np.tanh(x*drive)/np.tanh(drive);# lift the quiet tail so the street answers back
    e=np.sqrt(np.convolve(x*x,np.ones(900)/900,'same')+1e-9);x=x*np.minimum(4,(0.22/np.maximum(e,.02))**.45);x[:4]*=np.linspace(0,1,4);return x/np.abs(x).max()*.95
def tail(mid,L):
    x=load(G+mid+'.flac');i=onset(x);x=x[i+int(.055*SR):][:int(L*SR)];x=x*np.minimum(1,np.arange(len(x))/(.02*SR));n=len(x)//2;x[-n:]*=np.linspace(1,0,n);x=filt(x,'highpass=f=60');return x/np.abs(x).max()*.6
out={}
def put(k,x,br='112k'):
    p=subprocess.run(['ffmpeg','-v','error','-f','f64le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,'-f','mp3','-'],input=np.asarray(x).tobytes(),capture_output=True,check=True).stdout
    out[k]=base64.b64encode(p).decode();x=np.asarray(x)
def raw(k,f,L=None,g=.9,af=None,br='80k'):
    x=load(f);x=x[onset(x,.05):]
    if L:x=cut(x,min(L,len(x)/SR),.2)
    if af:x=filt(x,af)
    put(k,x/np.abs(x).max()*g,br)
for i in(1,2):put(f'g0_{i}',shot(f'revolver/smith-wesson-642-near-shot{i}',f'revolver/smith-wesson-642-mid-shot{i}',.95,2.4,.9,6))
for i in(1,2,3,4):put(f'g1_{i}',shot(f'automatic/ppsh-near-shot{i}',f'automatic/ppsh-mid-shot{i}',.30,2.0,.45,4))
put('t1',tail('automatic/ppsh-mid-shot1',1.1),'80k')
for i in(1,2):put(f'g2_{i}',shot(f'shotgun/mossberg-near-shot{i}',f'shotgun/mossberg-mid-shot{i}',1.15,2.8,1,8))
for i in(1,2):put(f'g3_{i}',shot(f'rifle/ar-15-near-shot{i}',f'rifle/ar-15-mid-shot{i}',.62,2.4,.8,5))
put('t3',tail('rifle/ar-15-mid-shot1',1.3),'80k')
for i in(1,2,3,4):put(f'g4_{i}',shot(f'automatic/ak-47-near-shot{i}',f'automatic/ak-47-mid-shot{(i-1)%2+1}',.46,2.6,.7,7))
put('t4',tail('automatic/ak-47-mid-shot1',1.4),'80k')
for i in(1,2):put(f'g5_{i}',shot(f'pistol/1911-45-near-shot{i}',f'pistol/1911-45-mid-shot{i}',.8,2.4,.9,8))
raw('pump',S+'pump.wav');raw('shell_1',S+'shell-1.wav');raw('shell_2',S+'shell-2.wav');raw('rel',S+'reload.wav');raw('relp',S+'reloadPistol.wav');raw('swap',S+'swap.wav')
raw('dry',M+'dry.ogg');raw('thud',M+'knife-hit.ogg');raw('boom_1',S+'boom-1.wav',None,.95,None,'112k');raw('boom_2',S+'boom-2.wav',None,.95,None,'112k')
for i in range(1,5):raw(f'step_{i}',S+f'stepDirt-{i}.wav',None,.6,None,'64k')
for i in range(1,7):raw(f'groan_{i}',Z+f'groan-{i}.mp3',None,.8,None,'56k');raw(f'snarl_{i}',Z+f'snarl-{i}.mp3',None,.8,None,'56k')
for i in range(1,5):raw(f'die_{i}',Z+f'death-{i}.mp3',None,.8,None,'56k')
C='''// Real recordings, all CC0 (public domain). Built by tools/sounds.py.
// Gunshots: The Free Firearm Sound Library by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney (opengameart.org).
//   Deputy .38 = Smith & Wesson 642, Rattler SMG = PPSh-41, Barn Door 12 = Mossberg 12 gauge, Square Carbine = AR-15, Fairground LMG = AK-47, Wooden Gun = M1911 .45
// Pump and shells: Shotgun Reload Sound Effects by zer0_sol. Reloads: Gun reload sounds by SpringySpringo. Explosions: 25 CC0 bang / firework SFX.
// Footsteps: Fantozzi's Footsteps. Impact: 3 Melee sounds by remaxim. Zombie voices: Zombies Sound Pack by artisticdude.
'''
open('../src/data/sounds.js','w').write(C+'const SOUNDS={\n'+',\n'.join(f'{k}:"{v}"' for k,v in out.items())+'};\n')
print(len(out),'clips',os.path.getsize('../src/data/sounds.js')//1024,'KB')
