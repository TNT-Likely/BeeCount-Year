import base64
import hashlib
import re
import unittest

from bundle import outputs


class DistributionTest(unittest.TestCase):
    def test_reproducible_and_data_free(self):
        files = outputs()
        self.assertEqual(files, outputs())
        html = files["player.html"].decode()
        self.assertIn('id="story">@DATA@</script>', html)
        self.assertEqual(
            set(re.findall("@[A-Z]+@", html)), {"@DATA@", "@YEAR@", "@LABEL@"}
        )
        script = html.split("<script>")[1].split("</script>")[0]
        digest = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
        self.assertIn("script-src 'sha256-" + digest + "'", html)
        self.assertNotIn("http.client", files["annual_story.py"].decode())
        self.assertNotRegex(
            html, r"RAW_SENTINEL|bcmcp_|https?://(?!www.w3.org/)|/Users/"
        )
        self.assertNotIn('id="github"', html)
        self.assertNotIn("toggleTop", html)
        self.assertNotIn("activate-music", html)
        self.assertLess(len(files["player.html"]), 1500000)

    def test_embedded_header_and_entry(self):
        html = outputs()["player.html"].decode()
        self.assertIn("R.source === 'app' || R.source === 'web'", html)
        self.assertIn("#universe.embedded #top .logo", html)
        self.assertIn("embedded && R.invited === true", html)
        self.assertIn("annual-story-ready", html)
