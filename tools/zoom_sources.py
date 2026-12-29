"""Specialised registrations that must survive a generic tile rebuild."""

seti = ('stair','barque','staff','sun','jackal','unfinished','measures','people','back','white','stars')

# Input sizes in the upright wall frame, before the constrained 2x pass.
# None uses the full resolution lossless archival mosaic from kv17-plates.py.
frames = {
    'kv17/people':None, 'kv9/words':(4210,5690), 'kv17/lost2':(1264,3856),
    'kv9/boats':(6080,4130), 'kv17/measures':None, 'kv9/spell':(4232,3684),
    'kv9/rites':(5300,4212), 'kv17/osiris':(1272,3224),
    'kv17/stars':None, 'kv17/sun':None, 'kv17/isis':(1810,5522),
    'kv62/north':(6540,2714),
    'kv9/guardians':(5102,3332), 'kv9/columns':(3508,5038), 'kv9/sun-disc':(4020,3516),
}

# Registered at source resolution by upper.py, chamber_j.py and the ceiling
# registration pass. Keep the generic scaler from replacing these grids.
registered=('threshold','j-west','j-lid','j-south','j-north','j-vault','night','nut',
            'upper-b-wall','upper-sleepers','upper-b-damage','upper-c-band',
            'upper-h-procession','upper-h-boat','amduat','upper-h-descent',
            'upper-praise','upper-d-east','upper-passengers','snake-b','cobra',
            'upper-b-sky','upper-c-sky','upper-d-sky','upper-b-script','upper-b-sun','upper-d-west',
            'upper-captives','upper-serpent','upper-c-east','upper-c-west','upper-osiris','upper-rod')
frames.update({'kv9/'+name:None for name in registered})

# Reproject directly from the full originals instead of enlarging a base
# plate. Keep the UV frame fixed across both grids.
frames.update({
    'kv9/g-sky': (2416,4247), 'kv9/h-sky': (2443,5208),
    'kv9/f-soffit': (1584,567), 'kv9/frontal': (2716,1100),
    'kv9/stars': (1075,2079), 'kv9/rear': (588,2058),
    'kv9/jamb-r': (760,2730), 'kv9/jamb-l': (760,2730),
    'kv9/praise': (903,3066), 'kv9/crown': (2730,368),
    'kv9/upper-d-recess': None, 'kv17/disk': (992,3026),
    'kv62/south': (2402,1930)
})
