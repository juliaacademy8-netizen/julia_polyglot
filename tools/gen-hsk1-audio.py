"""Makes public/hsk1/audio/*.mp3 for shared/hsk1-course.js.
Needs: pip install sherpa-onnx praat-parselmouth soundfile, ffmpeg, node, and the open model
kokoro-multi-lang-v1_1 (Kokoro, Apache-2.0) and the recognizer sherpa-onnx-paraformer-zh-small-2024-03-09, both from
k2-fsa/sherpa-onnx releases. Run: python3 tools/gen-hsk1-audio.py <folder with both models>
Every clip is listened to by the recognizer and made again until the pinyin matches.
Single syllables get an exact textbook tone contour (the voice alone reads them with a falling end)."""
import sys, os, json, subprocess, re, unicodedata, tempfile
import numpy as np, soundfile as sf, parselmouth, sherpa_onnx as s
from parselmouth.praat import call
d = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); out = os.path.join(root, 'public/hsk1/audio')
os.makedirs(out, exist_ok=True)
ONLY = sys.argv[2:]  # optional: only these clip ids
clips = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./shared/hsk1-course.js').clips()))"], cwd=root))
clips = [c for c in clips if not ONLY or c[0] in ONLY]
m = os.path.join(d, 'kokoro-multi-lang-v1_1/'); a = os.path.join(d, 'sherpa-onnx-paraformer-zh-small-2024-03-09/')
tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=m+'model.onnx', voices=m+'voices.bin', tokens=m+'tokens.txt', data_dir=m+'espeak-ng-data', dict_dir=m+'dict', lexicon=m+'lexicon-us-en.txt,'+m+'lexicon-zh.txt'), num_threads=2)))
rec = s.OfflineRecognizer.from_paraformer(paraformer=a+'model.int8.onnx', tokens=a+'tokens.txt')
from pypinyin import lazy_pinyin
from scipy.signal import resample_poly
def heard(x, sr):
    st = rec.create_stream(); st.accept_waveform(16000, np.concatenate([np.zeros(5000), resample_poly(x, 2, 3), np.zeros(5000)]).astype(np.float32)); rec.decode_stream(st)
    return re.sub(r'\W', '', st.result.text)
SID = (3, 40, 48)
MARK = {'\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4}
# (time share, semitones around the voice's middle), after the 5-level scale: 55, 35, 214, 51
SHAPE = {0: [(0, 0), (1, -2.5)], 1: [(0, 4), (1, 4)], 2: [(0, -1), (.3, -1.2), (1, 5)], 3: [(0, -2), (.5, -6.5), (.65, -6.3), (1, -.5)], 4: [(0, 5.5), (.15, 5.5), (1, -6)]}
DUR = {0: .28, 1: .42, 2: .46, 3: .58, 4: .34}
def tone(py):
    t = [MARK[c] for c in unicodedata.normalize('NFD', py) if c in MARK]
    return t[0] if t else 0
def shape(x, sr, tn, mid=225.0):
    snd = parselmouth.Sound(np.asarray(x, dtype=float), sr)
    p = snd.to_pitch(.005, 90, 500); f = p.selected_array['frequency']; ts = p.xs()[f > 0]
    t0, t1 = ts[0], ts[-1]; m = call(snd, 'To Manipulation', .005, 90, 500)
    pt = call('Create PitchTier', 'p', 0, snd.duration)
    for a, st in SHAPE[tn]: call(pt, 'Add point', t0 + a * (t1 - t0), mid * 2 ** (st / 12))
    dt = call('Create DurationTier', 'd', 0, snd.duration); k = min(2.2, max(.6, DUR[tn] / (t1 - t0)))
    for a, v in ((t0 - .001, 1), (t0, k), (t1, k), (t1 + .001, 1)): call(dt, 'Add point', a, v)
    call([pt, m], 'Replace pitch tier'); call([dt, m], 'Replace duration tier')
    return call(m, 'Get resynthesis (overlap-add)').values[0]
# The voice adds a short "e" (about 0.2 s) before every clip. It is cut off where the sound changes most,
# at a point where the recognizer hears exactly the wanted words.
def flux(x, sr):
    f = sr // 100; w = np.hanning(f * 3); n = (len(x) - f * 3) // f
    S = np.array([np.log1p(200 * np.abs(np.fft.rfft(x[i*f:i*f+f*3] * w))[:120]) for i in range(min(n, 50))]); S = S / (np.linalg.norm(S, axis=1, keepdims=True) + 1e-6)
    return np.array([np.linalg.norm(S[min(len(S)-1, i+3)] - S[max(0, i-3)]) for i in range(len(S))])
same = lambda t, han: lazy_pinyin(t) == lazy_pinyin(han)
for c in clips:
    cid, zh, py = c[:3]; male = len(c) > 3 and c[3] == 'b'
    han = ''.join(re.findall(r'[\u4e00-\u9fff]', zh)); one = len(han) == 1
    text = zh if zh[-1] in '！？。' else zh + '。'; best = None
    for k, sp in enumerate((.85, .8, .9, .75, .85, .8)):
        g = tts.generate(text, sid=SID[k % len(SID)] if k > 2 else SID[0], speed=sp); sr = g.sample_rate; x = np.array(g.samples)
        x = x[np.where(np.abs(x) > .03 * np.abs(x).max())[0][0]:]; fl = flux(x, sr); cuts = list(range(12, 32))
        order = sorted(cuts, key=lambda i: -fl[i]) if len(fl) > 32 else cuts
        for i in (sorted(order[:7]) if one else order[:12]):
            y = x[int((i + 1) * sr / 100):]
            if one:
                try: y = shape(y, sr, tone(py))
                except Exception: continue
            t = heard(y, sr); ok = same(t, han) or (one and lazy_pinyin(t)[:1] == lazy_pinyin(han))
            if best is None or ok: best = (y, t, ok)
            if ok: break
        if best and best[2]: break
    x, t, ok = best
    if not ok: print('CHECK', cid, zh, py, '-> heard', t, flush=True)
    if male: x = call(parselmouth.Sound(x.astype(float), sr), 'Change gender', 75, 500, .86, 135, 1, 1).values[0]
    x = x[:np.where(np.abs(x) > .02 * np.abs(x).max())[0][-1] + sr // 8]
    h = sr // 100; x[:h] = x[:h] * np.linspace(0, 1, h); x = np.concatenate([np.zeros(sr // 25), x / np.abs(x).max() * .89])
    w = tempfile.mktemp('.wav'); sf.write(w, x, sr)
    subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-b:a', '40k', os.path.join(out, cid + '.mp3')]); os.remove(w)
print(len(clips), 'clips')
