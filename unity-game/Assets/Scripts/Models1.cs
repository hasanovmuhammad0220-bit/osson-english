using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>1-guruh: raqamlar, ranglar, yuzlar, belgilar va osmon jismlari.</summary>
public static partial class Models
{
    static readonly Dictionary<string, Action> group1 = new Dictionary<string, Action>
    {
        ["keycap_1"] = () => Digit("1", "FF5A5F"), ["keycap_2"] = () => Digit("2", "FF9A3D"), ["keycap_3"] = () => Digit("3", "FFC21C"),
        ["keycap_4"] = () => Digit("4", "3FC45A"), ["keycap_5"] = () => Digit("5", "16B8B0"), ["keycap_6"] = () => Digit("6", "3D9BFF"),
        ["keycap_7"] = () => Digit("7", "6C6BFF"), ["keycap_8"] = () => Digit("8", "A05CFF"), ["keycap_9"] = () => Digit("9", "FF5FA8"),
        ["keycap_10"] = () => { G("1", -0.44, 0, 0, 1.2, 0.15, "FF5A5F"); G("0", 0.36, 0, 0, 1.2, 0.15, "3D9BFF"); },
        ["red_circle"] = () => Paint("F3263B"), ["blue_circle"] = () => Paint("2468FF"), ["green_circle"] = () => Paint("2DB84B"),
        ["yellow_circle"] = () => Paint("FFD21F"), ["white_circle"] = () => Paint("FFFFFF"), ["black_circle"] = () => Paint("23222E"),
        ["brown_circle"] = () => Paint("8A4B22"), ["radio_button"] = () => Paint("8D929E"),
        ["pink_heart"] = () => { Heart(0, 0, 0, 0.8, 0.62, "FF85BC"); B(-0.38, 0.38, -0.22, 0.12, 0.08, 0.05, "FFD3E6"); },
        ["red_heart"] = () => { Heart(0, 0, 0, 0.8, 0.62, "F3263B"); B(-0.38, 0.38, -0.22, 0.12, 0.08, 0.05, "FF9AA5"); },
        ["grinning_face"] = Grin, ["slightly_smiling_face"] = Smile, ["pensive_face"] = Pensive, ["tired_face"] = Tired,
        ["thinking_face"] = Thinking, ["sleeping_face"] = Sleeping, ["crying_face"] = Crying, ["angry_face"] = Angry,
        ["check_mark_button"] = () => { S(0, 0, 0, 1.5, 1.5, 0.34, 0.16, "2DB84B", 4); T(0.13, "FFFFFF", -0.42, 0.0, -0.2, -0.13, -0.32, -0.2); T(0.13, "FFFFFF", -0.13, -0.32, -0.2, 0.44, 0.38, -0.2); },
        ["cross_mark"] = () => { T(0.2, "F3263B", -0.55, 0.55, 0, 0.55, -0.55, 0); T(0.2, "F3263B", 0.55, 0.55, 0, -0.55, -0.55, 0); },
        ["right_arrow"] = () => In(0, 0, 0, 0, 0, 0, 1, () => Arrow("2F7BFF")), ["down_arrow"] = () => In(0, 0, 0, 0, 0, -90, 1, () => Arrow("FF8A1C")),
        ["up_arrow"] = () => In(0, 0, 0, 0, 0, 90, 1, () => Arrow("2DB84B")), ["up_right_arrow"] = () => In(0, 0, 0, 0, 0, 45, 1, () => Arrow("A05CFF")),
        ["back_arrow"] = () => { T(0.15, "FF8A1C", -0.35, 0.42, 0, 0.3, 0.42, 0); ArcT(0.15, "FF8A1C", 0.3, 0, 0, 0.42, 90, -90); T(0.15, "FF8A1C", 0.3, -0.42, 0, -0.45, -0.42, 0); In(-0.55, 0.42, 0, 0, 0, 180, 1, () => Tip("FF8A1C")); },
        ["infinity"] = () => T(0.14, "6C6BFF", 0, 0, 0, 0.3, 0.3, -0.06, 0.62, 0.32, 0, 0.84, 0, 0, 0.62, -0.32, 0, 0.3, -0.3, 0.06, 0, 0, 0, -0.3, 0.3, 0.06, -0.62, 0.32, 0, -0.84, 0, 0, -0.62, -0.32, 0, -0.3, -0.3, -0.06, 0, 0, 0),
        ["prohibited"] = () => { Ring(0, 0, 0, 0.66, 0.15, "F3263B"); T(0.14, "F3263B", -0.46, 0.46, 0, 0.46, -0.46, 0); },
        ["play_button"] = () => { S(0, 0, 0, 1.5, 1.5, 0.34, 0.16, "2F7BFF", 4); XAt(0.06, 0, -0.2, 0.22, "FFFFFF", 0.14, -0.36, 0.5, -0.36, -0.5, 0.5, 0); },
        ["repeat_button"] = () => Both(s => In(0, 0, 0, 0, 0, s > 0 ? 0 : 180, 1, () => { ArcT(0.13, s > 0 ? "2DB84B" : "2F7BFF", 0, 0, 0, 0.6, 170, 32); In(0.6 * Math.Cos(0.2), 0.6 * Math.Sin(0.2), 0, 0, 0, -80, 0.95, () => Tip(s > 0 ? "2DB84B" : "2F7BFF")); })),
        ["red_exclamation_mark"] = () => { L("F3263B", 0, 0.92, 0.14, 0.89, 0.22, 0.78, 0.22, 0.62, 0.13, -0.18, 0.09, -0.26, 0, -0.28); B(0, -0.62, 0, 0.21, "F3263B", 22); },
        ["red_question_mark"] = () => { G("?", 0, 0.12, 0, 1.45, 0.17, "F3263B"); B(0, -0.72, 0, 0.19, "F3263B", 22); },
        ["input_latin_letters"] = () => Cubes("A", "B", "C"), ["input_numbers"] = () => Cubes("1", "2", "3"),
        ["bullseye"] = Target,
        ["speech_balloon"] = () => { In(0, 0.1, 0, 0, 0, 0, 1, () => { S(0, 0, 0, 1.7, 1.1, 0.42, 0.21, "3D9BFF", 5); XAt(-0.38, -0.62, 0, 0.3, "3D9BFF", 0.05, -0.2, 0.2, -0.22, -0.32, 0.22, 0.2); for (int i = -1; i <= 1; i++) B(i * 0.42, 0, -0.22, 0.13, 0.13, 0.08, "FFFFFF"); }); },
        ["thought_balloon"] = () => { foreach (var q in new[] { (0.0, 0.2, 0.5), (-0.5, 0.12, 0.36), (0.5, 0.14, 0.38), (-0.25, 0.46, 0.36), (0.28, 0.48, 0.36), (-0.2, -0.12, 0.34), (0.24, -0.1, 0.36) }) B(q.Item1, q.Item2, 0, q.Item3, q.Item3, q.Item3 * 0.75, "FFFFFF", 22); B(-0.52, -0.5, 0, 0.17, "FFFFFF"); B(-0.74, -0.74, 0, 0.1, "FFFFFF"); Star(0, 0.2, -0.42, 0.3, 0.16, "FFC21C"); },
        ["sun"] = () => { for (int i = 0; i < 12; i++) In(0, 0, 0, 0, 0, i * 30, 1, () => In(0, i % 2 == 0 ? 0.78 : 0.72, 0, 0, 0, 0, 1, () => L(12, i % 2 == 0 ? "FF9A1C" : "FFB92E", 0, 0.2, 0.03, 0.18, 0.13, -0.1, 0, -0.13))); B(0, 0, 0, 0.6, "FFD21F", 34); Both(s => { B(s * 0.2, 0.1, -0.56, 0.06, 0.085, 0.04, "5A3A12"); B(s * 0.34, -0.08, -0.49, 0.09, 0.06, 0.04, "FF9A5C"); }); FT(0.6, 0.03, "5A3A12", -0.16, -0.1, 0, -0.19, 0.16, -0.1); },
        ["crescent_moon"] = () => { In(0, 0, 0, 0, 0, 18, 1, () => X(0.44, "FFD54A", 0.03, Join(Arc(0, 0, 0.8, 0.8, 60, 300, 30), Arc(0.36, 0, 0.62, 0.62, 274, 86, 22)))); Star(0.42, 0.18, 0, 0.24, 0.16, "FFF0A6"); Star(0.62, -0.26, 0, 0.14, 0.1, "FFF0A6"); },
        ["last_quarter_moon"] = () => { In(0, 0, 0, 0, 0, 90, 1, () => Dome(0.8, "FFD968")); In(0, 0, 0, 0, 0, -90, 1, () => Dome(0.8, "3E4A7A")); foreach (var q in new[] { (-0.35, 0.3, 0.1), (-0.25, -0.2, 0.14), (-0.5, -0.05, 0.08) }) { var f = OnBall(0.8, q.Item1, q.Item2); m.Patch(Vector3.zero, Vector3.one * 0.8f, f, (float)q.Item3 * 1.3f, 8, C("EDBB3C")); } },
        ["droplet"] = () => { Ls("36A9FF", 0, 0.95, 0.04, 0.88, 0.14, 0.66, 0.32, 0.36, 0.48, 0.08, 0.56, -0.18, 0.54, -0.4, 0.42, -0.6, 0.22, -0.72, 0, -0.76); B(-0.22, -0.14, -0.45, 0.09, 0.18, 0.06, "D6F1FF"); },
        ["snowflake"] = () => { for (int i = 0; i < 6; i++) In(0, 0, 0, 0, 0, i * 60, 1, () => { T(0.075, "8FD8FF", 0, 0, 0, 0, 0.82, 0); Both(s => { T(0.06, "BFEAFF", 0, 0.42, 0, s * 0.24, 0.62, 0); T(0.05, "BFEAFF", 0, 0.66, 0, s * 0.15, 0.8, 0); }); }); B(0, 0, 0, 0.17, 0.17, 0.12, "FFFFFF"); },
    };

    static void Digit(string d, string c) => G(d, 0, 0, 0, 1.25, 0.18, c);

    static void Paint(string c)
    {
        In(0, 0, 0, -16, 0, -6, 1, () =>
        {
            L(36, "A9B7D1", 0.60, 0.50, 0.62, 0.53, 0.66, 0.52, 0.66, 0.46, 0.62, 0.42, 0.62, -0.58, 0.66, -0.62, 0.66, -0.68, 0.60, -0.70, 0, -0.70);
            L(36, "EEF2FA", 0.625, 0.26, 0.635, 0.24, 0.635, -0.42, 0.625, -0.44);
            Cyl(0, 0.45, 0, 0.61, 0.1, c, 0.04, 36);
            foreach (var q in new[] { (-60.0, 0.55), (-28.0, 0.9), (4.0, 0.5), (30.0, 0.75), (62.0, 0.42) })
                In(0, 0, 0, 0, q.Item1, 0, 1, () => { T(0.1, c, 0, 0.5, -0.56, 0, 0.48, -0.66, 0, 0.5 - q.Item2, -0.66); B(0, 0.48 - q.Item2, -0.66, 0.125, 0.14, 0.1, c); });
            T(0.03, "7E8DAA", -0.66, 0.4, 0, -0.62, 0.9, 0.1, 0, 1.12, 0.14, 0.62, 0.9, 0.1, 0.66, 0.4, 0);
        });
    }

    static void Tip(string c) => X(0.36, c, 0.1, -0.12, 0.42, -0.12, -0.42, 0.42, 0);
    static void Arrow(string c) => X(0.36, c, 0.1, -0.85, 0.22, -0.85, -0.22, 0.02, -0.22, 0.02, -0.6, 0.85, 0, 0.02, 0.6, 0.02, 0.22);

    static void Cubes(string a, string b, string c)
    {
        void One(string t, double x, double y, double ry, string col) => In(x, y, 0, 0, ry, 0, 1, () => { S(0, 0, 0, 0.72, 0.72, 0.72, 0.1, col); S(0, 0, -0.34, 0.56, 0.56, 0.08, 0.03, "FFFFFF"); G(t, 0, 0, -0.4, 0.36, 0.05, col); });
        One(a, -0.42, -0.36, 10, "FF5A5F"); One(b, 0.42, -0.36, -10, "2F7BFF"); One(c, 0, 0.38, 4, "2DB84B");
    }

    static void Target()
    {
        for (int i = 0; i < 4; i++) Disc(0, 0, -i * 0.05, 0.82 - i * 0.2, 0.18, i % 2 == 0 ? "F3263B" : "FFFFFF", 0.03, 40);
        In(0, 0, -0.22, -28, -38, 0, 1, () => { T(0.035, "FFC21C", 0, 0, 0, 0, 0, -0.62); In(0, 0, -0.62, 0, 0, 0, 1, () => { S(0, 0, -0.1, 0.36, 0.03, 0.3, 0.012, "2F7BFF"); S(0, 0, -0.1, 0.03, 0.36, 0.3, 0.012, "2F7BFF"); }); });
    }

    // ---- Yuzlar ----

    static Vector3 OnBall(double r, double x, double y) => V(x, y, -Math.Sqrt(Math.Max(0, r * r - x * x - y * y)));

    /// <summary>Shar yuzasi bo'ylab chizilgan chiziq: og'iz, qosh.</summary>
    static void FT(double ball, double r, string c, params double[] xy)
    {
        var p = new double[xy.Length / 2 * 3];
        for (int i = 0; i < xy.Length / 2; i++) { var q = OnBall(ball, xy[i * 2], xy[i * 2 + 1]); p[i * 3] = q.x; p[i * 3 + 1] = q.y; p[i * 3 + 2] = q.z; }
        T(r, c, p);
    }

    const string Ink = "4A2E12";
    static void Head(string c = "FFC928") => B(0, 0, 0, 0.8, c, 40);
    static void Eye(double x, double y, double w, double h, bool shine = true)
    {
        var q = OnBall(0.8, x, y);
        B(q.x, q.y, q.z, w, h, 0.05, Ink);
        if (shine) B(q.x - w * 0.3, q.y + h * 0.35, q.z - 0.045, w * 0.3, w * 0.3, 0.015, "FFFFFF", 10);
    }
    static void Cheeks(string c = "FF9A4A") => Both(s => { var q = OnBall(0.79, s * 0.46, -0.1); B(q.x, q.y, q.z, 0.11, 0.075, 0.04, c); });

    /// <summary>Ochiq og'iz: ichida tish yoki til.</summary>
    static void Mouth(double y, double w, double h, bool teeth, bool up)
    {
        In(V(0, y, -Math.Sqrt(0.64 - y * y) + 0.03), Vector3.zero, Vector3.one, () =>
        {
            In(V(0, 0, 0), V(-y * 60, 0, up ? 0 : 180), Vector3.one, () =>
            {
                X(0.12, "7A1F2B", 0.06, Join(new[] { w, 0.0 }, new[] { -w, 0.0 }, Arc(0, 0, w, h, 190, 350, 12)));
                if (teeth) S(0, -0.055, -0.05, w * 1.7, 0.1, 0.06, 0.03, "FFFFFF");
                B(0, -h * 0.72, -0.045, w * 0.5, h * 0.2, 0.03, "FF6F7D");
            });
        });
    }

    static void Grin() { Head(); Both(s => { FT(0.8, 0.045, Ink, s * 0.27 - 0.12, 0.17, s * 0.27, 0.29, s * 0.27 + 0.12, 0.17); }); Mouth(-0.05, 0.4, 0.4, true, true); Cheeks(); }
    static void Smile() { Head(); Both(s => Eye(s * 0.26, 0.16, 0.08, 0.12)); FT(0.8, 0.045, Ink, -0.34, -0.16, -0.18, -0.32, 0, -0.37, 0.18, -0.32, 0.34, -0.16); Cheeks(); }
    static void Pensive()
    {
        Head();
        Both(s => { FT(0.8, 0.04, Ink, s * 0.4, 0.06, s * 0.28, 0.0, s * 0.15, 0.05); FT(0.8, 0.035, Ink, s * 0.42, 0.24, s * 0.28, 0.33, s * 0.16, 0.38); });
        FT(0.8, 0.042, Ink, -0.2, -0.4, 0, -0.32, 0.2, -0.4);
        var t = OnBall(0.8, 0.34, -0.16); B(t.x, t.y, t.z, 0.06, 0.1, 0.05, "5BC4FF");
    }
    static void Tired()
    {
        Head();
        Both(s => { FT(0.8, 0.042, Ink, s * 0.42, 0.28, s * 0.18, 0.14); FT(0.8, 0.042, Ink, s * 0.42, 0.02, s * 0.18, 0.14); });
        Mouth(-0.42, 0.26, 0.26, false, false);
        T(0.03, "5BC4FF", 0.62, 0.5, -0.3, 0.68, 0.4, -0.32); B(0.68, 0.38, -0.32, 0.07, 0.1, 0.07, "5BC4FF");
    }
    static void Sleeping()
    {
        Head();
        Both(s => FT(0.8, 0.042, Ink, s * 0.27 - 0.13, 0.1, s * 0.27, 0.02, s * 0.27 + 0.13, 0.1));
        var q = OnBall(0.8, 0, -0.32); B(q.x, q.y, q.z, 0.1, 0.12, 0.04, "7A1F2B"); Cheeks();
        G("Z", 0.5, 0.6, -0.5, 0.42, 0.06, "3D7BFF"); G("Z", 0.78, 0.92, -0.3, 0.26, 0.045, "6FA4FF");
    }
    static void Crying()
    {
        Head();
        Both(s =>
        {
            Eye(s * 0.27, 0.16, 0.085, 0.11);
            FT(0.8, 0.035, Ink, s * 0.42, 0.32, s * 0.28, 0.4, s * 0.15, 0.44);
            FT(0.81, 0.07, "5BC4FF", s * 0.3, 0.02, s * 0.33, -0.2, s * 0.32, -0.42);
            var q = OnBall(0.82, s * 0.32, -0.46); B(q.x, q.y, q.z, 0.1, 0.12, 0.07, "5BC4FF");
        });
        FT(0.8, 0.045, Ink, -0.17, -0.4, 0, -0.3, 0.17, -0.4);
    }
    static void Angry()
    {
        Head("F4503A");
        Both(s => { Eye(s * 0.26, 0.08, 0.08, 0.1); FT(0.82, 0.055, "5A1410", s * 0.46, 0.36, s * 0.13, 0.2); });
        FT(0.8, 0.05, "5A1410", -0.26, -0.42, -0.12, -0.3, 0.12, -0.3, 0.26, -0.42);
        Both(s => { B(s * 0.66, 0.66, 0, 0.17, "FFFFFF"); B(s * 0.84, 0.74, 0, 0.12, "FFFFFF"); });
    }
    static void Thinking()
    {
        Head();
        Both(s => Eye(s * 0.26 + 0.03, 0.18, 0.08, 0.11));
        FT(0.81, 0.038, Ink, -0.42, 0.36, -0.28, 0.42, -0.14, 0.38); FT(0.81, 0.038, Ink, 0.14, 0.46, 0.3, 0.56, 0.44, 0.48);
        FT(0.8, 0.042, Ink, -0.16, -0.18, 0.02, -0.17, 0.2, -0.22);
        const string h = "FFA62B";
        B(-0.24, -0.62, -0.62, 0.23, 0.18, 0.16, h, 20);
        T(0.085, h, -0.32, -0.55, -0.68, -0.38, -0.36, -0.74, -0.36, -0.24, -0.76);
        T(0.08, h, -0.16, -0.54, -0.72, 0.06, -0.44, -0.8, 0.26, -0.42, -0.78);
        for (int i = 0; i < 2; i++) T(0.075, h, -0.1, -0.62 - i * 0.12, -0.72, 0.06, -0.62 - i * 0.12, -0.76);
    }
}
