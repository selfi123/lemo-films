#!/usr/bin/env python3
"""Narration + timeline for long-form #1: "Why Karaoke Has a Bouncing Ball".

Reads SCENES below, synthesises every clip with edge-tts (en-US-AndrewNeural, +6%),
measures the audio, lays the clips out scene by scene and writes:
  voice/s{scene}_{clip}.wav     narration clips (24 kHz mono)
  voice/timeline.json           scene + clip starts (absolute and scene-relative)
  voice/lines.json              [{id, text}]
  timeline.js                   window.TIMELINE = {...} for the film page

Run:  python3 build_voice.py [--pad-to SECONDS] [--force]
"""
import asyncio
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.abspath(os.path.join(HERE, '..'))
VOICE = 'en-US-AndrewNeural'
RATE = '+6%'
GAP = 0.34          # pause between clips inside a scene
LEAD_IN = 0.55      # narration starts this long after the lead (chapter card clears a little)

# (id, chapter title, lead, tail, [clips])
SCENES = [
    ('open', 'The dot', 1.30, 1.60, [
        "It's Friday night. The room goes dark. The screen lights up, a red dot hops from word to word, and a room full of strangers starts to sing.",
        "You've seen this dot. You've followed it. But it's older than karaoke, older than television — almost as old as cinema itself.",
        "And it was invented for one very simple reason: to make a room full of people sing together.",
        "Tonight, in Tokyo and Seoul, in Manila and London, in a thousand small rooms, the same little dot is waiting. And in the next eight minutes, you'll know exactly where it came from.",
    ]),
    ('ny1924', 'New York, 1924', 3.10, 1.70, [
        "New York, 1924. Picture palaces. Silent films. A piano player in the pit. And an audience that already knows how to sing along.",
        "Between films, song slides were projected on the screen: the words to a popular tune, and the whole theater sang it together.",
        "Song slides were big business. Publishers sold the sheet music, printed the words on glass slides, and shipped them to theaters across the country. The audience did the rest.",
        "The problem was timing. How do a few hundred strangers know exactly when each word starts? In a movie theater, nobody can hear the person next to them.",
        "In New York, two brothers ran a cartoon studio. Max and Dave Fleischer.",
        "Max had invented the rotoscope, and their cartoons were drawn by hand, frame by frame.",
        "The rotoscope let them trace real film, one frame at a time, so a drawn character could move like a living person. It was slow, patient work.",
        "In 1924 they tried something new: cartoon shorts that were really songs. They called them Song Car-Tunes.",
        "The lyrics appeared on the screen, and the audience was invited to sing.",
        "But a written instruction was not enough. Words on their own left a room full of strangers guessing. They needed something to follow.",
    ]),
    ('ball', 'The ball', 2.90, 1.80, [
        "But words alone aren't enough. A crowd stumbles. It speeds up, slows down, loses its place.",
        "Then the Fleischers tried something so simple it's almost silly: a ball.",
        "An animated ball, hopping over the words — one hop per syllable. When the ball landed on a word, you sang that word.",
        "And here is the clever part: the ball was timed to the song. Each hop was drawn to match a beat, so the audience could see the next word coming before they had to sing it.",
        "It was a metronome, a conductor and a teacher, all in one, and it was drawn by hand, frame by frame.",
        "The instruction said it all: Follow the bouncing ball.",
        "The first ball films appeared in the mid-1920s — My Bonnie Lies Over the Ocean, in 1925, is usually named as the first.",
        "It worked. The ball didn't just mark time. It turned a crowd of strangers into a chorus.",
        "And by 1926, the Fleischers were ready to give that ball a voice.",
    ]),
    ('sound', '1926 — Sound on film', 2.90, 1.80, [
        "In 1926, the Fleischers did it again. They made a sing-along cartoon with synchronized sound: My Old Kentucky Home.",
        "Using Lee De Forest's sound-on-film process, they recorded a singer and an orchestra, and locked the voice to the picture.",
        "One of the first cartoons ever made with sound.",
        "The ball bounced in time, and the whole theater heard the tune, the words, and the ball together.",
        "A little dog on the screen said it best: Follow the ball, and join in, everybody.",
        "It was a simple trick of timing, but it only worked because the sound and the picture were finally inseparable. Where the ball landed, the voice landed too.",
        "A year later came The Jazz Singer, and cinema learned to talk.",
        "But the bouncing ball had already shown what sound was really for. Not just to make people listen — to make them join in.",
        "The Song Car-Tunes ran for about two years, dozens of films. Then they stopped. But the idea didn't.",
        "A few years later, the studio brought the ball back in a new sing-along series called Screen Songs, and the ball kept working in cinemas.",
        "The Screen Songs ran through the 1930s, often with a live bandleader introducing the cartoon. The ball had become a permanent piece of theater furniture: cheap, cheerful, and always in time.",
    ]),
    ('tv', '1950s–1961 — Television', 2.90, 1.80, [
        "Then came the 1950s, and television moved into the living room. Sing-along shows arrived.",
        "The biggest was Mitch Miller's Sing Along with Mitch, from 1961: a chorus on screen, lyrics along the bottom of the picture, and a studio full of people singing — the audience at home invited to follow the bouncing ball.",
        "Miller was an oboe player turned record executive who became one of the most familiar faces on American television, waving his chorus along and inviting the whole country to sing with him.",
        "The show ran through most of the 1960s, and for a few minutes every week, the oldest trick in the movies was sitting right there in your living room.",
        "The ball had left the cinema. It had learned to talk, and moved into the home.",
        "But its strangest stop was still to come — in a bar in Japan.",
    ]),
    ('kobe', '1971 — Kobe, Japan', 2.90, 2.00, [
        "Japan, 1971. Daisuke Inoue is a drummer in a bar band in Kobe.",
        "One of his regulars, a company man, is going on a business trip and asks Inoue to come along and play his favorite songs at a party. Inoue can't go.",
        "So he thinks: what if the music could go without me?",
        "He isn't an engineer. With a friend, he builds a machine out of an amplifier, a coin box, and an eight-track car stereo.",
        "He calls it the 8-Juke. For a hundred yen, it plays a backing track, and the customer sings over it.",
        "Inoue rents eleven machines to bars around Kobe.",
        "Bars that could never afford a live band could suddenly offer a whole orchestra in a box. The machines spread across Japan, and copycats followed.",
        "He doesn't patent it. He is making music, he says, not inventions. So the idea is free — and it spreads.",
        "Inoue never got rich from the machine he didn't patent. In 2004, he was given the Ig Nobel Peace Prize for inventing karaoke: a prize for work that first makes people laugh, and then makes them think.",
        "Karaoke: kara, empty; okesutora, orchestra. The empty orchestra. A band that isn't there — so that you can be the singer.",
    ]),
    ('screen', '1980s — The machine gets a screen', 2.90, 1.80, [
        "The first karaoke machines had no screen at all. Singers flipped through a lyric book to find the verse.",
        "Then came the 1980s: laser disc karaoke, CD plus Graphics, video karaoke — lyrics on a television, and a colour moving from word to word.",
        "There it is again. Not a bouncing ball this time, but the same job: tell you when.",
        "In Japan, karaoke boxes — small private rooms rented by the hour — turned singing into a night out with friends. Then the idea spread across Asia, Europe and America.",
        "Meanwhile the screen kept changing: from laser disc to CD, from CD to video, from video to the internet. The words moved from a book to a wall to the phone in your hand.",
        "By the 2000s, home machines, sing-along channels, and the karaoke screen we know today: a line of words, and a colour that fills them in as you sing.",
        "And even then, in millions of rooms, the ball itself never quite went away. It simply kept hopping, word after word, telling a room full of people when to begin.",
    ]),
    ('works', 'Today — Why it still works', 2.90, 1.80, [
        "So why has a hundred-year-old trick survived every new technology? Because timing is the hard part of singing together.",
        "You don't need to know the song well. You don't need to read music. You don't need to be brave.",
        "Think about what a singer really needs: the tune, the words, and the exact moment to start. The first two are already on the screen. The ball handles the third.",
        "The ball does the timing. It's the conductor that never judges you, that doesn't care whether you're any good, and that quietly gives a room of strangers permission to be a chorus.",
        "That's why it outlasted the piano roll, the laser disc, and the CD. Formats change, but an audience still needs a conductor.",
        "The best ideas are often like that. Not a new instrument — just a simple way of showing people when to begin.",
    ]),
    ('end', 'One little ball', 1.60, 4.60, [
        "From a hand-drawn ball in a New York cinema in 1924, to a red dot on a karaoke screen tonight. Same trick. Same job.",
        "One little ball. A hundred years of people singing along.",
        "So the next time a red dot hops across the screen, say hello. You're looking at a very old idea that still knows exactly how to get a room to sing.",
    ]),
]


async def synth(text, mp3, wav, force=False, sem=None):
    if sem:
        async with sem:
            return await _synth1(text, mp3, wav, force)
    return await _synth1(text, mp3, wav, force)


async def _synth1(text, mp3, wav, force):
    import edge_tts
    if force or not os.path.exists(wav) or os.path.getsize(wav) < 2000:
        for attempt in range(4):
            try:
                c = edge_tts.Communicate(text, VOICE, rate=RATE)
                await c.save(mp3)
                if os.path.getsize(mp3) > 1000:
                    break
            except Exception as e:  # noqa: BLE001
                print('  tts retry', attempt, repr(e)[:100], flush=True)
                await asyncio.sleep(1.5 + attempt * 2)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '24000', '-ac', '1',
                        '-c:a', 'pcm_s16le', wav], check=True)
        os.remove(mp3)


def dur_of(wav):
    import soundfile as sf
    return float(sf.info(wav).frames) / float(sf.info(wav).samplerate)


async def main():
    args = sys.argv[1:]
    force = '--force' in args
    pad_to = None
    if '--pad-to' in args:
        pad_to = float(args[args.index('--pad-to') + 1])
    sem = asyncio.Semaphore(4)
    jobs = []
    for si, (sid, title, lead, tail, clips) in enumerate(SCENES):
        for ci, text in enumerate(clips):
            wav = os.path.join(HERE, f's{si}_{ci}.wav')
            mp3 = os.path.join(HERE, f's{si}_{ci}.mp3')
            jobs.append(synth(text, mp3, wav, force, sem))
    await asyncio.gather(*jobs)

    lines = []
    scenes = []
    t_abs = 0.0
    for si, (sid, title, lead, tail, clips) in enumerate(SCENES):
        cs = []
        t = lead + LEAD_IN
        for ci, text in enumerate(clips):
            wav = os.path.join(HERE, f's{si}_{ci}.wav')
            d = dur_of(wav)
            up = 0.04 * (len(text.split()) % 3 == 0)  # tiny breathing jitter
            cid = f's{si}_{ci}'
            lines.append({'id': cid, 'text': text, 'dur': round(d, 3)})
            cs.append({'id': cid, 'text': text, 'start': round(t, 3), 'end': round(t + d, 3), 'dur': round(d, 3)})
            t += d + GAP + up
        t = t - GAP - 0.04 * (len(clips[-1].split()) % 3 == 0) + tail
        scenes.append({'id': sid, 'title': title, 'index': si, 'start': round(t_abs, 3), 'dur': round(t, 3),
                       'end': round(t_abs + t, 3), 'lead': lead, 'tail': tail, 'clips': cs})
        t_abs += t

    # optional: stretch tails evenly so the film reaches a target length (>= 8:05 for mid-roll ads)
    if pad_to:
        extra = pad_to - t_abs
        if extra > 0.5:
            each = extra / len(scenes)
            t_abs = 0.0
            for sc in scenes:
                sc['dur'] = round(sc['dur'] + each, 3)
                sc['end'] = round(t_abs + sc['dur'], 3)
                sc['start'] = round(t_abs, 3)
                sc['tail'] = round(sc['tail'] + each, 3)
                t_abs += sc['dur']

    tl = {'fps': 24, 'width': 1920, 'height': 1080, 'total': round(t_abs, 3), 'gap': GAP, 'leadIn': LEAD_IN, 'scenes': scenes}
    json.dump(tl, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
    json.dump(lines, open(os.path.join(HERE, 'lines.json'), 'w'), indent=1)
    with open(os.path.join(FILM, 'timeline.js'), 'w') as f:
        f.write('// generated by voice/build_voice.py — scene + clip starts in seconds\n')
        f.write('window.TIMELINE = ' + json.dumps(tl, indent=1) + ';\n')
    words = sum(len(c['text'].split()) for sc in scenes for c in sc['clips'])
    print(f'\n{len(scenes)} scenes, {sum(len(s["clips"]) for s in scenes)} clips, {words} words, total {t_abs:.1f}s = {int(t_abs//60)}:{t_abs%60:04.1f}')
    for sc in scenes:
        print(f"  {sc['index']} {sc['id']:<7} {sc['start']:7.1f} -> {sc['end']:7.1f}  ({sc['dur']:5.1f}s)  {sc['title']}")
        for c in sc['clips']:
            print(f"      +{c['start']:5.1f} ({c['dur']:4.1f}s) {c['id']}: {c['text'][:70]}")


if __name__ == '__main__':
    asyncio.run(main())
