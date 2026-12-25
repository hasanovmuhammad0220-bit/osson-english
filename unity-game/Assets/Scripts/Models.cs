using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Buyumlarning haqiqiy 3D modellari. Kalit — sayt yuboradigan "image" nomi (masalan "open_book").
/// Ro'yxatda yo'q nom uchun o'yin rasmni saytdan oladi, shuning uchun yangi so'z qo'shilganda bu faylni o'zgartirish shart emas.
/// Har model taxminan 0.8 radiusli sharga sig'adi, old tomoni -Z ga qaragan.
/// </summary>
public static partial class Models
{
    static readonly Dictionary<string, Mesh> cache = new Dictionary<string, Mesh>();
    static Color C(string hex) => World.Hex(hex);
    static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);

    static readonly Dictionary<string, Action<MeshMaker>> list = new Dictionary<string, Action<MeshMaker>>
    {
        ["open_book"] = Book, ["red_apple"] = Apple, ["door"] = Door, ["chair"] = Chair, ["house"] = House, ["soccer_ball"] = Ball,
        ["egg"] = Egg, ["tangerine"] = Orange, ["pen"] = Pen, ["handbag"] = Bag, ["cat"] = Cat, ["dog"] = Dog,
    };

    public static IEnumerable<string> Names { get { foreach (var k in list.Keys) yield return k; foreach (var k in more.Keys) yield return k; } }

    /// <summary>Model bo'lmasa null. Har model birinchi kerak bo'lganda yasaladi va saqlanadi.</summary>
    public static Mesh Get(string image)
    {
        if (string.IsNullOrEmpty(image)) return null;
        if (cache.TryGetValue(image, out var mesh)) return mesh;
        var maker = new MeshMaker();
        if (list.TryGetValue(image, out var make)) make(maker);
        else if (more.TryGetValue(image, out var draw))
        {
            m = maker;
            In(0, 0, 0, -9, 0, 0, 1, draw); // sal tepadan ko'rinadi
            maker.Fit(0.92f);
        }
        else return null;
        return cache[image] = maker.Build(image);
    }

    public static bool Has(string image) => !string.IsNullOrEmpty(image) && (list.ContainsKey(image) || more.ContainsKey(image));

    static void Book(MeshMaker m)
    {
        var tilt = Matrix4x4.Rotate(Quaternion.Euler(-58, 0, 0));
        Color cover = C("2F6BFF"), page = C("FFF8E7"), line = C("A9B8D6");
        for (int s = -1; s <= 1; s += 2)
        {
            m.At(tilt * Matrix4x4.TRS(V(s * 0.03f, 0, 0), Quaternion.Euler(0, 0, s * 13), Vector3.one));
            m.Soft(V(s * 0.40f, -0.02f, 0), V(0.80f, 0.09f, 1.14f), 0.045f, cover);
            m.Soft(V(s * 0.375f, 0.075f, 0), V(0.72f, 0.13f, 1.02f), 0.05f, C("E9DFC8"));
            m.Soft(V(s * 0.365f, 0.125f, 0), V(0.70f, 0.09f, 1.00f), 0.045f, page);
            for (int i = 0; i < 6; i++)
                m.Soft(V(s * 0.37f - (i == 5 ? 0.09f : 0), 0.172f, 0.34f - i * 0.135f), V(i == 5 ? 0.30f : 0.48f, 0.012f, 0.035f), 0.006f, line, 2);
        }
        m.At(tilt);
        m.Soft(V(0, 0.02f, 0), V(0.13f, 0.10f, 1.14f), 0.05f, C("1E4FD0"));
        m.Tube(new[] { V(0.05f, 0.14f, 0.45f), V(0.06f, 0.17f, 0), V(0.08f, 0.13f, -0.50f), V(0.10f, 0.02f, -0.68f) }, 0.032f, 0.032f, C("FF4D5E"), 8);
    }

    static void Fruit(MeshMaker m, float rx, float ry, float dimple, float taper, Color top, Color side, Color low)
    {
        const int n = 26;
        var p = new Vector2[n + 1];
        var c = new Color[n + 1];
        for (int i = 0; i <= n; i++)
        {
            float a = Mathf.PI * i / n, r = Mathf.Max(0, Mathf.Sin(a)), y = Mathf.Cos(a);
            float x = rx * Mathf.Pow(r, 0.82f) * (1 - taper * Mathf.Clamp01(-y * 0.9f + 0.05f));
            float d = Mathf.Exp(-(x * x) / 0.045f);
            p[i] = new Vector2(i == 0 || i == n ? 0 : x, y * ry - (y > 0 ? d * dimple : -d * dimple * 0.45f));
            c[i] = y > 0 ? Color.Lerp(side, top, Mathf.Pow(y, 3)) : Color.Lerp(side, low, -y);
        }
        m.Lathe(Vector3.zero, p, c, 40);
    }

    static void Leaf(MeshMaker m, Vector3 at, Vector3 turn, float s)
    {
        m.At(at, turn);
        m.Ball(V(0.24f * s, 0, 0), V(0.26f, 0.045f, 0.13f) * s, C("55C54A"), 18);
        m.Tube(new[] { V(0.02f, 0.03f, 0) * s, V(0.24f, 0.052f, 0) * s, V(0.44f, 0.03f, 0) * s }, 0.014f * s, 0.006f * s, C("2F9A3C"), 6);
        m.At(Vector3.zero);
    }

    static void Apple(MeshMaker m)
    {
        Fruit(m, 0.74f, 0.68f, 0.30f, 0.26f, C("FF9A3D"), C("F0263C"), C("B80F35"));
        m.Tube(new[] { V(0, 0.34f, 0), V(0.02f, 0.58f, 0), V(0.10f, 0.80f, 0) }, 0.045f, 0.055f, C("7A4A28"));
        Leaf(m, V(0.05f, 0.62f, -0.04f), V(0, 25, 28), 1.15f);
    }

    static void Orange(MeshMaker m)
    {
        Fruit(m, 0.76f, 0.66f, 0.10f, 0.02f, C("FFB02E"), C("FF8A1C"), C("F06A0A"));
        m.Ball(V(0, 0.57f, 0), V(0.10f, 0.05f, 0.10f), C("3E9B3F"), 12);
        m.Tube(new[] { V(0, 0.58f, 0), V(0.01f, 0.70f, 0) }, 0.03f, 0.035f, C("6B8E3A"));
        Leaf(m, V(0.03f, 0.63f, -0.03f), V(0, 30, 18), 1.25f);
        Leaf(m, V(-0.03f, 0.62f, 0), V(0, 170, 14), 0.95f);
    }

    static void Door(MeshMaker m)
    {
        Color frame = C("FFF1D6"), wood = C("E2703A"), dark = C("C2552A"), gold = C("FFC93C");
        m.At(Vector3.zero, default, 0.86f);
        m.Soft(V(-0.52f, 0.02f, 0), V(0.16f, 1.78f, 0.26f), 0.05f, frame);
        m.Soft(V(0.52f, 0.02f, 0), V(0.16f, 1.78f, 0.26f), 0.05f, frame);
        m.Soft(V(0, 0.90f, 0), V(1.26f, 0.18f, 0.30f), 0.06f, frame);
        m.Soft(V(0, -0.90f, -0.08f), V(1.34f, 0.14f, 0.46f), 0.05f, C("B9B4C7"));
        m.Soft(V(0, 0, 0.09f), V(0.94f, 1.68f, 0.03f), 0.01f, C("3B2A4A"));
        // Eshik sal ochiq turadi: 3D ekani darrov bilinadi
        m.At(Matrix4x4.Scale(Vector3.one * 0.86f) * Matrix4x4.TRS(V(-0.44f, 0, -0.04f), Quaternion.Euler(0, 24, 0), Vector3.one));
        m.Soft(V(0.44f, 0, 0), V(0.88f, 1.64f, 0.11f), 0.04f, wood);
        m.Soft(V(0.44f, 0.38f, -0.05f), V(0.60f, 0.60f, 0.06f), 0.03f, dark);
        m.Soft(V(0.44f, 0.38f, -0.07f), V(0.48f, 0.48f, 0.06f), 0.03f, C("F08A4E"));
        m.Soft(V(0.44f, -0.40f, -0.05f), V(0.60f, 0.62f, 0.06f), 0.03f, dark);
        m.Soft(V(0.44f, -0.40f, -0.07f), V(0.48f, 0.50f, 0.06f), 0.03f, C("F08A4E"));
        m.Ball(V(0.78f, -0.02f, -0.13f), Vector3.one * 0.075f, gold, 16);
        m.Soft(V(0.78f, -0.02f, -0.06f), V(0.11f, 0.22f, 0.04f), 0.02f, gold);
    }

    static void Chair(MeshMaker m)
    {
        Color wood = C("D98B4A"), dark = C("B86C33"), seat = C("FF5E6C");
        m.At(V(0, -0.05f, 0), V(-8, 28, 0), 0.92f);
        foreach (var x in new[] { -0.40f, 0.40f })
        {
            m.Tube(new[] { V(x * 1.10f, -0.85f, -0.44f), V(x, -0.12f, -0.36f) }, 0.055f, 0.075f, wood);
            m.Tube(new[] { V(x * 1.10f, -0.85f, 0.48f), V(x, -0.10f, 0.38f), V(x * 0.96f, 0.90f, 0.52f) }, 0.055f, 0.065f, wood);
            m.Tube(new[] { V(x * 1.05f, -0.52f, -0.40f), V(x * 1.05f, -0.52f, 0.43f) }, 0.035f, 0.035f, dark, 8);
        }
        m.Soft(V(0, -0.06f, 0), V(1.00f, 0.13f, 0.96f), 0.06f, wood);
        m.Soft(V(0, 0.06f, -0.02f), V(0.88f, 0.17f, 0.84f), 0.08f, seat, 6);
        m.Soft(V(0, 0.80f, 0.50f), V(0.92f, 0.26f, 0.12f), 0.055f, wood);
        for (int i = -1; i <= 1; i++) m.Tube(new[] { V(i * 0.22f, 0.02f, 0.40f), V(i * 0.22f, 0.72f, 0.49f) }, 0.04f, 0.04f, dark, 8);
    }

    static void House(MeshMaker m)
    {
        m.At(V(0, -0.08f, 0), V(-6, 24, 0), 0.92f);
        m.Lathe(V(0, -0.62f, 0), new[] { new Vector2(0, 0.06f), new Vector2(0.80f, 0.05f), new Vector2(0.88f, -0.03f), new Vector2(0.80f, -0.12f), new Vector2(0, -0.14f) }, new[] { C("6FCB4B"), C("6FCB4B"), C("5DBB40"), C("4AA53A"), C("4AA53A") }, 36);
        m.Soft(V(0, -0.18f, 0), V(1.02f, 0.86f, 0.84f), 0.05f, C("FFE9C4"));
        m.At(Matrix4x4.TRS(V(0, -0.08f, 0), Quaternion.Euler(-6, 24, 0), Vector3.one * 0.92f) * Matrix4x4.TRS(V(0, 0.27f, 0), Quaternion.Euler(0, 0, 45), Vector3.one));
        m.Soft(Vector3.zero, V(0.70f, 0.70f, 0.80f), 0.04f, C("FFE9C4"));
        for (int s = -1; s <= 1; s += 2)
        {
            m.At(Matrix4x4.TRS(V(0, -0.08f, 0), Quaternion.Euler(-6, 24, 0), Vector3.one * 0.92f) * Matrix4x4.TRS(V(s * 0.33f, 0.50f, 0), Quaternion.Euler(0, 0, -s * 42), Vector3.one));
            m.Soft(Vector3.zero, V(0.98f, 0.13f, 1.08f), 0.06f, C(s < 0 ? "FF5A5F" : "F2454F"));
        }
        m.At(V(0, -0.08f, 0), V(-6, 24, 0), 0.92f);
        m.Soft(V(0.34f, 0.74f, 0.15f), V(0.18f, 0.44f, 0.18f), 0.03f, C("C9705A"));
        m.Soft(V(0.34f, 0.96f, 0.15f), V(0.24f, 0.08f, 0.24f), 0.03f, C("FFF1D6"));
        m.Soft(V(-0.22f, -0.34f, -0.43f), V(0.30f, 0.54f, 0.07f), 0.03f, C("A65A32"));
        m.Ball(V(-0.12f, -0.34f, -0.48f), Vector3.one * 0.03f, C("FFC93C"), 10);
        m.Soft(V(0.24f, -0.16f, -0.42f), V(0.36f, 0.34f, 0.07f), 0.03f, C("FFFFFF"));
        m.Soft(V(0.24f, -0.16f, -0.45f), V(0.26f, 0.24f, 0.05f), 0.02f, C("59B8FF"));
        m.Soft(V(0.24f, -0.16f, -0.47f), V(0.03f, 0.26f, 0.04f), 0.01f, C("FFFFFF"), 2);
        m.Ball(V(0, 0.36f, -0.42f), V(0.10f, 0.10f, 0.03f), C("59B8FF"), 16);
    }

    static void Ball(MeshMaker m)
    {
        var size = Vector3.one * 0.78f;
        m.Ball(Vector3.zero, size, C("FCFCFF"), 44);
        float g = 1.618f;
        var turn = Quaternion.Euler(18, 12, 8);
        foreach (var d in new[] { V(0, 1, g), V(0, 1, -g), V(0, -1, g), V(0, -1, -g), V(1, g, 0), V(1, -g, 0), V(-1, g, 0), V(-1, -g, 0), V(g, 0, 1), V(-g, 0, 1), V(g, 0, -1), V(-g, 0, -1) })
            m.Patch(Vector3.zero, size, turn * d, 0.36f, 5, C("27345C"));
    }

    static void Egg(MeshMaker m)
    {
        m.At(V(0, 0, 0), V(-6, 0, 7));
        const int n = 26;
        var p = new Vector2[n + 1];
        var c = new Color[n + 1];
        for (int i = 0; i <= n; i++)
        {
            float a = Mathf.PI * i / n, y = Mathf.Cos(a);
            p[i] = new Vector2(i == 0 || i == n ? 0 : 0.54f * Mathf.Sin(a) * (1 - 0.17f * y), y * 0.72f + 0.08f);
            c[i] = Color.Lerp(C("FFD9B5"), C("FFF0DE"), y * 0.5f + 0.5f);
        }
        m.Lathe(Vector3.zero, p, c, 40);
        // Tuxum idishi
        var cup = C("4C9BFF");
        m.Lathe(Vector3.zero, new[] { new Vector2(0.53f, -0.10f), new Vector2(0.60f, -0.08f), new Vector2(0.62f, -0.14f), new Vector2(0.54f, -0.42f), new Vector2(0.30f, -0.62f), new Vector2(0.16f, -0.70f), new Vector2(0.18f, -0.76f), new Vector2(0.38f, -0.82f), new Vector2(0.40f, -0.87f), new Vector2(0, -0.88f) },
            new[] { cup, C("FFFFFF"), cup, cup, cup, cup, cup, cup, cup, cup }, 40);
    }

    static void Pen(MeshMaker m)
    {
        m.At(Vector3.zero, V(0, 0, -38));
        Color blue = C("2F6BFF"), deep = C("1E46B8"), metal = C("DDE4F2");
        m.Lathe(Vector3.zero, new[] { new Vector2(0, 0.96f), new Vector2(0.08f, 0.95f), new Vector2(0.10f, 0.90f), new Vector2(0.10f, 0.80f), new Vector2(0.15f, 0.78f), new Vector2(0.175f, 0.74f), new Vector2(0.175f, 0.12f), new Vector2(0.18f, 0.10f) }, new[] { C("FFC93C"), C("FFC93C"), C("FFC93C"), C("FFC93C"), deep, deep, deep, deep }, 28);
        m.Lathe(Vector3.zero, new[] { new Vector2(0.185f, 0.13f), new Vector2(0.19f, 0.10f), new Vector2(0.185f, 0.04f) }, new[] { C("FFC93C"), C("FFC93C"), C("FFC93C") }, 28);
        m.Lathe(Vector3.zero, new[] { new Vector2(0.17f, 0.05f), new Vector2(0.17f, -0.50f), new Vector2(0.155f, -0.60f), new Vector2(0.12f, -0.72f) }, new[] { blue, blue, blue, blue }, 28);
        m.Lathe(Vector3.zero, new[] { new Vector2(0.125f, -0.70f), new Vector2(0.11f, -0.76f), new Vector2(0.03f, -0.93f), new Vector2(0, -0.97f) }, new[] { metal, metal, metal, C("27345C") }, 28);
        m.Tube(new[] { V(0, 0.70f, -0.17f), V(0, 0.68f, -0.24f), V(0, 0.24f, -0.22f) }, 0.032f, 0.036f, C("FFC93C"), 8);
    }

    static void Bag(MeshMaker m)
    {
        m.At(V(0, -0.14f, 0), V(-6, 22, 0), 0.94f);
        Color body = C("FF6F91"), dark = C("E0496F"), gold = C("FFC93C");
        m.Soft(V(0, -0.14f, 0), V(1.34f, 0.98f, 0.54f), 0.17f, body, 6);
        m.Soft(V(0, 0.10f, -0.05f), V(1.38f, 0.56f, 0.54f), 0.15f, dark, 6);
        m.Tube(new[] { V(-0.46f, 0.28f, 0), V(-0.40f, 0.72f, 0), V(0, 0.96f, 0), V(0.40f, 0.72f, 0), V(0.46f, 0.28f, 0) }, 0.065f, 0.065f, dark, 12);
        foreach (var x in new[] { -0.46f, 0.46f }) m.Ball(V(x, 0.33f, 0), Vector3.one * 0.10f, gold, 14);
        m.Soft(V(0, -0.14f, -0.33f), V(0.24f, 0.22f, 0.09f), 0.04f, gold);
        m.Ball(V(0, -0.14f, -0.385f), Vector3.one * 0.035f, C("B07A10"), 10);
    }

    static void Eyes(MeshMaker m, Vector3 at, float gap, float s)
    {
        foreach (var x in new[] { -gap, gap })
        {
            m.Ball(at + V(x, 0, 0), V(0.075f, 0.095f, 0.05f) * s, C("22253A"), 16);
            m.Ball(at + V(x - 0.02f * s, 0.035f * s, -0.043f * s), Vector3.one * 0.024f * s, Color.white, 8);
        }
    }

    static void Cat(MeshMaker m)
    {
        Color fur = C("FFA940"), light = C("FFF0DA"), dark = C("E07F1C"), pink = C("FF8FA3");
        m.At(V(0, -0.06f, 0), V(0, 14, 0), 0.94f);
        m.Ball(V(0, -0.42f, 0.10f), V(0.46f, 0.48f, 0.42f), fur, 28);
        m.Ball(V(0, -0.40f, -0.20f), V(0.28f, 0.34f, 0.16f), light, 20);
        foreach (var x in new[] { -0.19f, 0.19f }) { m.Tube(new[] { V(x, -0.35f, -0.24f), V(x, -0.80f, -0.32f) }, 0.12f, 0.10f, fur); m.Ball(V(x, -0.83f, -0.38f), V(0.13f, 0.09f, 0.16f), light, 14); }
        foreach (var x in new[] { -0.36f, 0.36f }) m.Ball(V(x, -0.72f, 0.02f), V(0.20f, 0.18f, 0.30f), fur, 16);
        m.Tube(new[] { V(0.30f, -0.72f, 0.36f), V(0.72f, -0.62f, 0.30f), V(0.80f, -0.15f, 0.24f), V(0.62f, 0.10f, 0.24f) }, 0.10f, 0.085f, fur);
        m.Ball(V(0.62f, 0.10f, 0.24f), Vector3.one * 0.10f, light, 12);
        m.Ball(V(0, 0.30f, -0.06f), V(0.58f, 0.48f, 0.46f), fur, 32);
        for (int s = -1; s <= 1; s += 2)
        {
            var root = Matrix4x4.TRS(V(0, -0.06f, 0), Quaternion.Euler(0, 14, 0), Vector3.one * 0.94f);
            m.At(root * Matrix4x4.TRS(V(s * 0.36f, 0.62f, -0.04f), Quaternion.Euler(0, 0, -s * 22), new Vector3(1, 1, 0.55f)));
            m.Lathe(Vector3.zero, new[] { new Vector2(0, 0.36f), new Vector2(0.05f, 0.33f), new Vector2(0.21f, 0f), new Vector2(0.20f, -0.10f) }, new[] { fur, fur, fur, fur }, 20);
            m.At(root * Matrix4x4.TRS(V(s * 0.355f, 0.61f, -0.13f), Quaternion.Euler(0, 0, -s * 22), new Vector3(1, 1, 0.35f)));
            m.Lathe(Vector3.zero, new[] { new Vector2(0, 0.25f), new Vector2(0.03f, 0.22f), new Vector2(0.13f, 0f), new Vector2(0.12f, -0.06f) }, new[] { pink, pink, pink, pink }, 16);
            m.At(root);
            m.Ball(V(s * 0.10f, 0.13f, -0.47f), V(0.13f, 0.10f, 0.09f), light, 16);
            for (int k = 0; k < 2; k++) m.Tube(new[] { V(s * 0.18f, 0.14f - k * 0.05f, -0.52f), V(s * 0.56f, 0.18f - k * 0.13f, -0.46f) }, 0.010f, 0.006f, C("8A5A2A"), 6, 2);
            m.Tube(new[] { V(s * 0.14f, 0.74f, -0.13f), V(s * 0.12f, 0.60f, -0.36f) }, 0.032f, 0.022f, dark, 8);
            m.Tube(new[] { V(s * 0.56f, 0.28f, -0.10f), V(s * 0.44f, 0.27f, -0.37f) }, 0.030f, 0.018f, dark, 8);
        }
        m.Tube(new[] { V(0, 0.77f, -0.14f), V(0, 0.60f, -0.40f) }, 0.034f, 0.024f, dark, 8);
        m.Ball(V(0, 0.20f, -0.555f), V(0.05f, 0.036f, 0.035f), pink, 12);
        Eyes(m, V(0, 0.33f, -0.485f), 0.215f, 1.05f);
    }

    static void Dog(MeshMaker m)
    {
        Color fur = C("E8B067"), light = C("FFF3E0"), brown = C("9A5B2E"), black = C("2A2430");
        m.At(V(0, -0.06f, 0), V(0, -14, 0), 0.94f);
        m.Ball(V(0, -0.42f, 0.10f), V(0.46f, 0.48f, 0.42f), fur, 28);
        m.Ball(V(0, -0.40f, -0.20f), V(0.29f, 0.34f, 0.16f), light, 20);
        foreach (var x in new[] { -0.20f, 0.20f }) { m.Tube(new[] { V(x, -0.35f, -0.24f), V(x, -0.80f, -0.32f) }, 0.125f, 0.11f, fur); m.Ball(V(x, -0.83f, -0.38f), V(0.14f, 0.09f, 0.17f), light, 14); }
        foreach (var x in new[] { -0.36f, 0.36f }) m.Ball(V(x, -0.72f, 0.02f), V(0.20f, 0.18f, 0.30f), fur, 16);
        m.Tube(new[] { V(-0.28f, -0.60f, 0.40f), V(-0.62f, -0.42f, 0.42f), V(-0.72f, -0.10f, 0.36f) }, 0.09f, 0.05f, brown);
        m.Tube(new[] { V(-0.30f, -0.08f, -0.20f), V(0, -0.14f, -0.36f), V(0.30f, -0.08f, -0.20f) }, 0.055f, 0.055f, C("F2454F"));
        m.Ball(V(0, -0.24f, -0.41f), V(0.075f, 0.075f, 0.03f), C("FFC93C"), 14);
        m.Ball(V(0, 0.32f, -0.04f), V(0.52f, 0.48f, 0.46f), fur, 32);
        m.Ball(V(0.22f, 0.38f, -0.33f), V(0.19f, 0.22f, 0.16f), brown, 18);
        m.Ball(V(0, 0.14f, -0.42f), V(0.25f, 0.18f, 0.20f), light, 22);
        m.Ball(V(0, 0.24f, -0.60f), V(0.095f, 0.07f, 0.06f), black, 16);
        m.Ball(V(0, -0.02f, -0.55f), V(0.075f, 0.11f, 0.035f), C("FF7A93"), 14);
        foreach (var s in new[] { -1f, 1f })
        {
            m.At(Matrix4x4.TRS(V(0, -0.06f, 0), Quaternion.Euler(0, -14, 0), Vector3.one * 0.94f) * Matrix4x4.TRS(V(s * 0.52f, 0.30f, -0.02f), Quaternion.Euler(0, 0, s * 14), Vector3.one));
            m.Ball(Vector3.zero, V(0.14f, 0.36f, 0.20f), brown, 20);
        }
        m.At(V(0, -0.06f, 0), V(0, -14, 0), 0.94f);
        Eyes(m, V(0, 0.38f, -0.475f), 0.20f, 1.05f);
    }
}
