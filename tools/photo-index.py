"""Index the licensed camera views used for each photographic surface."""
import ast
import json
from pathlib import Path

def read(name):
    return json.loads(Path('tools/'+name+'.json').read_text())

def table(filename,identifier):
    for n in ast.parse(Path('tools/'+filename+'.py').read_text()).body:
        if isinstance(n,ast.Assign) and getattr(n.targets[0],'id','')==identifier:
            return ast.literal_eval(n.value)
    raise ValueError(identifier)

files={**read('originals'),**read('upper')}
files.update({'kv17/full%d.jpg'%i:v for i,v in table('kv17-plates','SOURCES').items()})
plates={k:[v[0]] for k,v in read('rectangles').items()}
plates.update({'kv9/upper-'+name:[i] for name,i,*_ in table('upper','surfaces')})
plates['kv9/upper-b-sky']=[176,243]
plates['kv9/upper-b-sun']=[198,176,243]
plates['kv9/upper-guide']=[243]
plates['kv9/upper-b-king']=[243]
plates['kv9/upper-re']=[187,243]
plates['kv9/upper-cartouche']=[220,209]
for part in ['wing','jamb-l','jamb-r','soffit','return']:
    plates['kv9/upper-c-'+part]=[209]
plates['kv9/upper-d-sky'] += [272,22,175]
plates['kv9/upper-b-script']=[243,209,176]
plates['kv9/upper-c-west']=[270]
plates['kv9/upper-serpent']=[84,114]
plates['kv9/upper-rod']=[84,142,153,297]
plates['kv9/upper-c-east']=[271,142,84,124]
plates['kv9/upper-osiris']=[142,271]
plates['kv9/upper-d-west']=[174,171,172]
plates['kv9/upper-b-wall']=[176,187,243]
plates['kv9/upper-sleepers']=[176,243]
plates['kv9/upper-b-damage']=[243,209,176]
plates['kv9/upper-c-band']=[232,84,209]
plates['kv9/upper-praise']=[296]
plates['kv9/upper-d-east']=[20,22,23,174,142]
plates['kv9/upper-passengers']=[207,196,62,206]
plates['kv9/snake-b']=[196,206]
plates['kv9/cobra']=[61,196]
plates['kv9/upper-h-descent']=[215,222,227]
plates['kv9/upper-h-procession']=[235,222,236]
plates['kv9/upper-h-boat']=[222,235,239]
plates['kv9/amduat']=[225,226,230,239,222]
for name,indices in table('chamber_j','sources').items():
    plates['kv9/'+name]=indices
for name,(index,*_) in table('ceilings_ef','PLATES').items():
    plates['kv9/'+name]=[index]
plates.update({'kv9/caverns':[52,53],'kv17/barque':[108],'kv17/back':[113,54],'kv17/jackal':[53,111],
    'kv17/measures':list(table('kv17-plates','HOMOGRAPHIES')),'kv17/people':[82,50,47,79,45],
    'kv17/white':[79],'kv17/stair':[86],'kv17/staff':[46],'kv17/sun':[46]})
for name,i in table('parallax','PAIRS').items():
    plates['kv9/'+name].append(i)

for name,indices in read('coverage').items():
    plates['kv9/'+name]=indices
lookup={}
for key,images in sorted(plates.items()):
    room,name=key.split('/')
    if name in ['daylight','rock','planks']:continue
    suffix='' if room=='kv62' else '.jpg'
    lookup[key]=[files[room+'/full'+str(i)+suffix].split('/')[-1] for i in images]
Path('src/photos.json').write_text(json.dumps(lookup,indent=2)+'\n')
