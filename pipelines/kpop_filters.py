"""Title rules shared by kpop_songs.py (full rebuild) and kpop_new_songs.py (cloud job): which tracks are alternate versions."""
import re

SKIP = re.compile(r"\b(mixed|remixed|remixx|inst|instrumental|remix|mix|ver|version|sped|slowed|live|acoustic|karaoke|english|japanese|chinese|japan|edit|demo|acapella|a cappella|orchestra|piano|intro|outro|interlude|skit|mr removed|reprise|clean|radio)\b", re.I)
SKIP_MORE = re.compile(r"\b(arena tour|dome tour|world tour|concert|voice memo|commentary|medley|full length|edition|interview|eng|jpn?)\b|\bbts on\b|~|ano bashode", re.I)
SKIP_ALBUM = re.compile(r"\b(arena tour|dome tour|world tour|concert|commentary|interview)\b", re.I)   # "Edition" albums are real releases
CREDIT = re.compile(r"\s*[\(\[](from|music from|sung by|prod|feat|with)\b[^\)\]]*[\)\]]|\s*[\(\[][^\)\]]*\bost[\)\]]", re.I)   # credits are not part of the title
