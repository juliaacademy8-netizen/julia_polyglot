# Builds shared/unit-games.js: 6 individual phone games per unit (Units 1-13) from the project's own vocab and revision banks.
import sys, json, re, random
sys.dont_write_bytecode = True
PF = '/mnt/project-files'
sys.path.insert(0, PF + '/unit-ppts-1-7/src'); sys.path.insert(0, PF + '/unit-ppts-8-13/src')
import content as c17, content813 as c813
vocab = {u['n']: u for u in json.load(open(PF + '/word-quest-online/src/vocab.json'))}
bank = json.load(open(PF + '/revision-300-units1-13/src/bank.json'))
U = {u['n']: u for u in list(c17.U) + list(c813.U)}
GT = {1: ['to be', 'There is / There are'], 2: ['Present Simple', 'Adverbs of frequency', 'Verb patterns, can, possessives, this / these'],
      3: ['There is / There are', 'Verb patterns, can, possessives, this / these'], 4: ['Past Simple'], 5: ['Present Continuous', 'Verb patterns, can, possessives, this / these'],
      6: ['Comparatives'], 7: ['Short answers', 'Have to / Don’t have to'], 8: ['Be going to', 'Would like to'], 9: ['Present Perfect (experience)'],
      10: ['Much / many / any / a lot of', 'Me too / Me neither'], 11: ['Too much / too many / not enough', 'Superlatives'],
      12: ['Should / Shouldn’t', 'Because, so, before, after'], 13: ['Might', 'Present Perfect + how long, for, since']}
strip = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s)).strip()
one = lambda w: re.fullmatch(r"[A-Za-z][A-Za-z'\-]{2,13}", w or '') is not None
def fill(s, a): return re.sub(r'_{2,}', a, s, count=1)
def words_ok(s): n = len(s.split()); return 4 <= n <= 11 and '___' not in s and '[' not in s and '…' not in s and '/' not in s and '(' not in s
out = []
for n in range(1, 14):
    v = vocab[n]; u = U[n]; week = n if n <= 7 else n + 1
    bv = next(q for k, t, q in bank if k == 'V' and t.startswith('Unit %d ' % n))
    bg = [q for k, t, qs in bank if k == 'G' and t in GT[n] for q in qs]
    pairs = [{'q': i['en'], 'a': i['ru']} for i in v['items'] if len(i['en']) <= 28 and len(i['ru']) <= 32]
    clues = [{'q': g['a'], 'a': g['d']} for g in v['gaps'] if 'd' in g and one(g['a'])]
    clues += [{'q': i['en'], 'a': i['ru']} for i in v['items'] if one(i['en']) and i['en'] not in [c['q'] for c in clues]]
    gaps = [{'q': g['s'].replace('___', '____'), 'a': g['a']} for g in v['gaps'] if 's' in g]
    gaps += [{'q': q[1], 'a': q[2][q[3]], 'options': q[2]} for q in bv]
    gram = [{'q': q[1], 'a': q[2][q[3]], 'options': q[2]} for q in bg]
    sents = []
    for title, rules, ex in u['grammar']:
        for e in ex:
            for part in re.split(r' [–-] ', strip(e)):
                part = part.strip()
                if words_ok(part) and part not in sents: sents.append(part)
    for q in bg:
        a = q[2][q[3]]
        if q[1].count('____') == 1 and '…' not in a and '“' not in q[1]:
            s = fill(q[1], a)
            if words_ok(s) and s not in sents: sents.append(s)
    for line in u.get('script', [])[:0]: pass
    spell = []
    for g in v['gaps']:
        if one(g['a']) and len(g['a']) >= 4: spell.append({'q': g['a'], 'a': fill(g['s'].replace('___', '____'), g['a']) if 's' in g else g.get('d', '')})
    for i in v['items']:
        if one(i['en']) and len(i['en']) >= 4 and i['en'] not in [s['q'] for s in spell]: spell.append({'q': i['en'], 'a': ''})
    G = [
        ('words', 'matching', 'Words EN–RU', pairs, 8),
        ('clues', 'wordbuild', 'Build the word', clues, 8),
        ('gaps', 'grammar', 'Vocabulary: fill the gap', gaps, 10),
        ('grammar', 'grammar', 'Grammar quiz', gram, 10),
        ('sentences', 'sentence', 'Sentence builder', [{'q': s, 'a': ''} for s in sents], 6),
        ('spell', 'spelling', 'Listen and spell', spell, 8),
    ]
    for key, typ, title, items, per in G:
        if len(items) < 4: print('SKIP', n, key, len(items)); continue
        out.append({'key': 'u%d-%s' % (n, key), 'unit': n, 'week': week, 'type': typ, 'title': 'Unit %d: %s' % (n, title), 'perPlay': per, 'items': items})
    print(n, {k: len(i) for k, _, _, i, _ in G})
js = '''/* Unit games for the A1 English — IUSI course: 6 individual phone games per unit (Units 1–13).
 * Generated from the project's own vocabulary lists and revision bank (no coursebook text). Each finished game saves points per student. */
(function (root) {
  'use strict';
  const GAMES = %s;
  // Adds or refreshes the unit games in the A1 course (matched by key, so nothing is duplicated). Published, so students can play at once.
  async function seed(api, ctx, opts) {
    opts = opts || {};
    const course = opts.courseId ? ctx.store.get('courses', opts.courseId) : ctx.store.all('courses').find(c => /A1 English/.test(c.name || ''));
    if (!course) return { added: 0, updated: 0, course: null };
    let added = 0, updated = 0;
    const sig = (items) => JSON.stringify((items || []).map(i => [i.q, i.a || '', (i.options || []).join('|')])); // Postgres JSONB reorders keys
    for (const g of GAMES) {
      const old = ctx.store.all('games').find(x => x.courseId === course.id && x.key === g.key);
      if (old && sig(old.items) === sig(g.items) && old.perPlay === g.perPlay && old.title === g.title) continue;
      await api.saveGame(ctx, Object.assign({}, g, { id: old ? old.id : undefined, courseId: course.id, published: old ? old.published : true }));
      if (old) updated++; else added++;
    }
    return { added, updated, course: course.id };
  }
  const exp = { GAMES, seed };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp; else root.UnitGames = exp;
})(typeof window !== 'undefined' ? window : globalThis);
''' % json.dumps(out, ensure_ascii=False)
open(sys.argv[1], 'w').write(js)
print(len(out), 'games')
