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
plates['kv9/upper-b-sky'].append(243)
plates.update({'kv9/caverns':[52,53],'kv17/barque':[108],'kv17/back':[113,54],'kv17/jackal':[53,111],
    'kv17/measures':list(table('kv17-plates','HOMOGRAPHIES')),'kv17/people':[82,50,47,79,45],
    'kv17/white':[79],'kv17/stair':[86],'kv17/staff':[46],'kv17/sun':[46]})
for name,i in table('parallax','PAIRS').items():
    plates['kv9/'+name].append(i)

lookup={}
for key,images in sorted(plates.items()):
    room,name=key.split('/')
    if name in ['daylight','rock','planks']:continue
    suffix='' if room=='kv62' else '.jpg'
    lookup[key]=[files[room+'/full'+str(i)+suffix].split('/')[-1] for i in images]
Path('src/photos.json').write_text(json.dumps(lookup,indent=2)+'\n')
