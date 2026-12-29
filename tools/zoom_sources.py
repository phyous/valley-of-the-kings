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
