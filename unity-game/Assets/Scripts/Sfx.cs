using UnityEngine;

/// <summary>Tovushlar kod bilan hosil qilinadi: audio fayl yuklanmaydi.</summary>
public class Sfx : MonoBehaviour
{
    const int Rate = 44100;
    AudioSource source;
    AudioClip good, bad, pop, over;

    public bool Muted
    {
        get => source.mute;
        set { source.mute = value; PlayerPrefs.SetInt("mute", value ? 1 : 0); PlayerPrefs.Save(); }
    }

    void Awake()
    {
        source = gameObject.AddComponent<AudioSource>();
        source.playOnAwake = false;
        source.spatialBlend = 0;
        source.mute = PlayerPrefs.GetInt("mute", 0) == 1;
        good = Notes("good", new[] { 659.25f, 830.61f, 987.77f }, 0.075f, 0.45f, 0.30f);
        bad = Notes("bad", new[] { 233.08f, 185f }, 0.13f, 0.4f, 0.30f);
        pop = Pop();
        over = Notes("over", new[] { 523.25f, 440f, 349.23f, 392f, 523.25f }, 0.15f, 0.7f, 0.26f);
    }

    public void Good(int streak) => Play(good, 1 + Mathf.Min(streak - 1, 8) * 0.04f);
    public void Bad() => Play(bad, 1);
    public void Click() => Play(pop, 1);
    public void Over() => Play(over, 1);

    void Play(AudioClip c, float pitch)
    {
        source.pitch = pitch;
        source.PlayOneShot(c);
    }

    static AudioClip Notes(string name, float[] freq, float step, float tail, float volume)
    {
        var data = new float[(int)(Rate * (step * freq.Length + tail))];
        for (int n = 0; n < freq.Length; n++)
        {
            int from = (int)(Rate * step * n);
            for (int i = from; i < data.Length; i++)
            {
                float t = (i - from) / (float)Rate, w = 2 * Mathf.PI * freq[n] * t;
                float env = Mathf.Min(1, t * 200) * Mathf.Exp(-t * 7);
                data[i] += (Mathf.Sin(w) + 0.35f * Mathf.Sin(2 * w) + 0.12f * Mathf.Sin(3 * w)) * env * volume;
            }
        }
        return Clip(name, data);
    }

    static AudioClip Pop()
    {
        var data = new float[(int)(Rate * 0.12f)];
        float phase = 0;
        for (int i = 0; i < data.Length; i++)
        {
            float t = i / (float)Rate;
            phase += 2 * Mathf.PI * Mathf.Lerp(420, 900, t / 0.12f) / Rate;
            data[i] = Mathf.Sin(phase) * Mathf.Exp(-t * 32) * Mathf.Min(1, t * 400) * 0.4f;
        }
        return Clip("pop", data);
    }

    static AudioClip Clip(string name, float[] data)
    {
        int fade = 800; // oxirida "chirt" etmasin
        for (int i = 0; i < data.Length; i++)
            data[i] = Mathf.Clamp(data[i] * Mathf.Min(1, (data.Length - i) / (float)fade), -1, 1);
        var clip = AudioClip.Create(name, data.Length, 1, Rate, false);
        clip.SetData(data, 0);
        return clip;
    }
}
