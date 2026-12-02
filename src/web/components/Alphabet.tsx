import { useRef, useState } from "react";
import { ALPHABET } from "../../content/alphabet";
import { speakLetter, speechSupported } from "../speech";

/** 26 ta rangli harf. Bosilganda harf nomi inglizcha talaffuz qilinadi. */
export function Alphabet() {
  const [active, setActive] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const stop = useRef(false);

  function say(i: number) {
    setActive(ALPHABET[i].upper);
    return speakLetter(ALPHABET[i].upper, ALPHABET[i].speak);
  }

  async function playAll() {
    if (playing) {
      stop.current = true;
      return;
    }
    stop.current = false;
    setPlaying(true);
    for (let i = 0; i < ALPHABET.length && !stop.current; i++) {
      // Audio tugashini kutamiz (6 soniyadan ortiq emas), keyin qisqa pauza.
      await Promise.race([say(i), new Promise((r) => setTimeout(r, 6000))]);
      await new Promise((r) => setTimeout(r, 400));
    }
    setPlaying(false);
    setActive(null);
  }

  return (
    <div className="alphabet">
      <div className="row spread">
        <p className="muted small">Harfni bosing va inglizcha qanday o'qilishini eshiting.</p>
        {speechSupported && (
          <button className="btn" onClick={playAll}>{playing ? "To'xtatish" : "Hammasini tinglash"}</button>
        )}
      </div>
      <ol className="letters">
        {ALPHABET.map((l, i) => (
          <li key={l.upper}>
            <button
              className={`letter c${i % 8} ${l.vowel ? "vowel" : ""} ${active === l.upper ? "active" : ""}`}
              onClick={() => say(i)}
              aria-label={`${l.upper} harfi, o'qilishi: ${l.say}${l.vowel ? ", unli" : ""}`}
            >
              <span className="letter-main" lang="en">{l.upper}{l.lower}</span>
              <span className="letter-say">[{l.say.split(" ")[0]}]</span>
              {l.vowel && <span className="letter-tag">unli</span>}
            </button>
          </li>
        ))}
      </ol>
      <p className="muted small">5 ta unli harf: A, E, I, O, U. Qolgan 21 tasi undosh.</p>
    </div>
  );
}
