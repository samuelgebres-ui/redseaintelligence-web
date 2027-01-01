"""Offline regression checks for evidence boundaries and snapshot safety."""
import json
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

import sync_frontlines_et as sync
from frontlines_events import normalize_events


class FrontlinesTests(unittest.TestCase):
    def test_deadline_keeps_cache(self):
        def delayed(*args, **kwargs):
            time.sleep(.5)
            raise TimeoutError

        with tempfile.TemporaryDirectory() as tmp, patch.object(sync, 'urlopen', delayed):
            root = Path(tmp)
            cache = root/'frontlines-et'
            cache.mkdir()
            previous = cache/'control.json'
            previous.write_text('{"cached":true}')
            start = time.monotonic()
            fetch = sync.fetch_all
            with patch.object(sync, 'fetch_all', lambda: fetch(.05)):
                self.assertEqual(sync.main(root), 0)
            self.assertLess(time.monotonic()-start, .45)
            self.assertEqual(previous.read_text(), '{"cached":true}')

    def test_quarantine_and_crosswalk(self):
        props = dict(ADM3_PCODE='ETH.001', ADM3_SRCID='ET01', ADM3_NAME='A-B')
        boundaries = [dict(properties=props)]
        for key in ('ETH.001', 'ET01', 'A B'):
            self.assertIn('ETH.001', sync.control_index(boundaries, {key:[]}))
        other = dict(ADM3_PCODE='ETH.002', ADM3_SRCID='ET02', ADM3_NAME='A B')
        with self.assertRaises(ValueError):
            sync.control_index(boundaries+[dict(properties=other)], {'A-B':[]})
        claims = []
        rows = [dict(start='2026-05-01', grade=g, actor='tdf', status='controlled', sources=[1])
                for g in ('B','C','D')]
        periods = sync.periods({'ETH.001':rows}, {'1':{}}, claims)
        self.assertEqual([p['grade'] for p in periods['ETH.001']], ['B'])
        self.assertEqual(len(claims), 2)
        self.assertTrue(all(not c['counts_in_totals'] and c['badge']==sync.CAUTION for c in claims))

    def test_strike_provenance(self):
        rows = [dict(id=1, status='verified', grade='C', sources=[1], type='airstrike',
                     fatalities=[0,3], weapons=['Su-27'], point=[38,10], date='2026-04-05')]
        events, strikes, _ = normalize_events(rows, {'1':{'outlet_type':'independent'}},
                                              {'features':{'features':[]}})
        self.assertEqual(events, strikes)
        self.assertEqual(strikes[0]['fatalities_min'], 0)
        self.assertEqual(strikes[0]['lon'], 38)
        self.assertEqual(strikes[0]['weapons'], ['Su-27'])
        self.assertFalse(strikes[0]['counts_in_totals'])

    def test_published_geography(self):
        geo = json.loads((sync.ROOT/'geo/eth-control-admin3.geojson').read_text())
        rows = [f['properties'] for f in geo['features']]
        self.assertEqual(len(rows),1148)
        self.assertEqual(len({p['adm3_pcode'] for p in rows}),1148)
        for p in rows:
            self.assertEqual(p['country_iso'],'ETH')
            self.assertGreater(p['area_km2'],0)
            if p['actor_code']:
                self.assertIn(p['grade'], ('A','B'))
                self.assertTrue(p['source_ids'])
                self.assertEqual(p['corroboration_status'],sync.confidence(p['grade']))
            else:
                self.assertIsNone(p['grade'])
                self.assertIsNone(p['color'])


if __name__ == '__main__':
    unittest.main()
