using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Scripting;

/// <summary>Sayt yuboradigan bitta so'z: inglizcha, o'zbekcha va 3D rasm nomi.</summary>
[Serializable, Preserve]
public class GameWord
{
    [Preserve] public string en;
    [Preserve] public string uz;
    [Preserve] public string image;
}

[Serializable, Preserve]
public class WordList
{
    [Preserve] public GameWord[] words;
}

public class Round
{
    public GameWord target;
    public List<GameWord> options;
}

/// <summary>
/// Har raund uchun 1 ta to'g'ri va 3 ta noto'g'ri so'z tanlaydi.
/// Bir raunddagi 4 ta rasm va 4 ta o'zbekcha matn har xil bo'ladi, aks holda ikkita to'g'ri javob chiqib qolardi.
/// </summary>
public class RoundPicker
{
    public const int Options = 4;
    readonly List<GameWord> words = new List<GameWord>();
    readonly List<GameWord> queue = new List<GameWord>();
    readonly System.Random rnd;
    GameWord last;

    public int Count => words.Count;

    public RoundPicker(IEnumerable<GameWord> source, int seed)
    {
        rnd = new System.Random(seed);
        foreach (var w in source)
            if (w != null && !string.IsNullOrEmpty(w.en) && !string.IsNullOrEmpty(w.uz)) words.Add(w); // rasmi yo'q so'z ham qatnashadi
    }

    /// <summary>Keyingi raund. 4 ta har xil so'z topilmasa null.</summary>
    public Round Next()
    {
        for (int tries = 0; tries <= words.Count; tries++)
        {
            if (queue.Count == 0) Refill();
            if (queue.Count == 0) return null;
            var target = queue[0];
            queue.RemoveAt(0);
            var options = Pick(target);
            if (options == null) continue;
            last = target;
            return new Round { target = target, options = options };
        }
        return null;
    }

    /// <summary>Xato qilingan so'z 3 raunddan keyin yana so'raladi, shunda yaxshi esda qoladi.</summary>
    public void Repeat(GameWord w)
    {
        queue.Remove(w);
        queue.Insert(Mathf.Min(3, queue.Count), w);
    }

    void Refill()
    {
        queue.AddRange(words);
        Shuffle(queue);
        if (queue.Count > 1 && queue[0] == last) { queue.RemoveAt(0); queue.Add(last); }
    }

    List<GameWord> Pick(GameWord target)
    {
        var list = new List<GameWord> { target };
        int start = rnd.Next(words.Count), step = Step();
        for (int i = 0; i < words.Count && list.Count < Options; i++)
        {
            var w = words[(int)((start + (long)i * step) % words.Count)];
            if (list.TrueForAll(o => Differs(o, w))) list.Add(w);
        }
        if (list.Count < Options) return null;
        Shuffle(list);
        return list;
    }

    // So'zlar soni bilan umumiy bo'luvchisi yo'q qadam: ro'yxatni tasodifiy tartibda bir martadan aylanib chiqadi
    int Step()
    {
        if (words.Count < 3) return 1;
        while (true)
        {
            int s = rnd.Next(1, words.Count);
            int a = s, b = words.Count;
            while (b != 0) { int t = a % b; a = b; b = t; }
            if (a == 1) return s;
        }
    }

    public static bool Differs(GameWord a, GameWord b)
    {
        if ((a.image == b.image && !string.IsNullOrEmpty(a.image)) || string.Equals(a.en, b.en, StringComparison.OrdinalIgnoreCase)) return false;
        var left = Meanings(a.uz);
        foreach (var m in Meanings(b.uz)) if (left.Contains(m)) return false;
        return true;
    }

    /// <summary>"mashina, avto (rangli)" -> { "mashina", "avto" }.</summary>
    static HashSet<string> Meanings(string uz)
    {
        var set = new HashSet<string>();
        var s = uz.ToLowerInvariant();
        int open;
        while ((open = s.IndexOf('(')) >= 0)
        {
            int close = s.IndexOf(')', open);
            s = s.Remove(open, (close < 0 ? s.Length - 1 : close) - open + 1);
        }
        foreach (var part in s.Split(',', ';', '/'))
        {
            var p = part.Trim();
            if (p.Length > 0) set.Add(p);
        }
        if (set.Count == 0) set.Add(uz.Trim().ToLowerInvariant());
        return set;
    }

    void Shuffle<T>(List<T> l)
    {
        for (int i = l.Count - 1; i > 0; i--)
        {
            int j = rnd.Next(i + 1);
            (l[i], l[j]) = (l[j], l[i]);
        }
    }

#if UNITY_EDITOR
    /// <summary>Faqat Unity muharririda sinash uchun (saytda so'zlarni server beradi).</summary>
    public const string Sample = "{\"words\":[" +
        "{\"en\":\"apple\",\"uz\":\"olma\",\"image\":\"red_apple\"},{\"en\":\"book\",\"uz\":\"kitob\",\"image\":\"open_book\"}," +
        "{\"en\":\"cat\",\"uz\":\"mushuk\",\"image\":\"cat\"},{\"en\":\"dog\",\"uz\":\"it\",\"image\":\"dog\"}," +
        "{\"en\":\"egg\",\"uz\":\"tuxum\",\"image\":\"egg\"},{\"en\":\"house\",\"uz\":\"uy\",\"image\":\"house\"}," +
        "{\"en\":\"orange\",\"uz\":\"apelsin\",\"image\":\"tangerine\"},{\"en\":\"pen\",\"uz\":\"ruchka\",\"image\":\"pen\"}," +
        "{\"en\":\"bag\",\"uz\":\"sumka\",\"image\":\"handbag\"},{\"en\":\"ball\",\"uz\":\"to'p\",\"image\":\"soccer_ball\"}," +
        "{\"en\":\"door\",\"uz\":\"eshik\",\"image\":\"door\"},{\"en\":\"chair\",\"uz\":\"stul\",\"image\":\"chair\"}]}";
#endif
}
