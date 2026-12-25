using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>Modellarni qisqa yozish uchun asboblar. Hamma o'lcham modelning o'zida; Get oxirida pufakka moslab kattalashtiradi.</summary>
public static partial class Models
{
    static MeshMaker m; // hozir yasalayotgan model

    static Dictionary<string, Action> moreCache;
    static Dictionary<string, Action> more
    {
        get
        {
            if (moreCache != null) return moreCache;
            moreCache = new Dictionary<string, Action>();
            foreach (var g in Groups) foreach (var kv in g) moreCache[kv.Key] = kv.Value;
            return moreCache;
        }
    }

    static Vector3 V(double x, double y, double z) => new Vector3((float)x, (float)y, (float)z);

    /// <summary>Ichma-ich joylash: ichidagi hamma narsa shu joyga, burilishga va o'lchamga o'tadi.</summary>
    static void In(double x, double y, double z, double rx, double ry, double rz, double s, Action draw) => In(V(x, y, z), V(rx, ry, rz), Vector3.one * (float)s, draw);
    static void In(Vector3 p, Vector3 r, Vector3 s, Action draw)
    {
        var old = m.Place;
        m.Place = old * Matrix4x4.TRS(p, Quaternion.Euler(r), s);
        draw();
        m.Place = old;
    }

    static void Both(Action<double> draw) { draw(-1); draw(1); }

    static void B(double x, double y, double z, double rx, double ry, double rz, string c, int seg = 18) => m.Ball(V(x, y, z), V(rx, ry, rz), C(c), seg);
    static void B(double x, double y, double z, double r, string c, int seg = 16) => m.Ball(V(x, y, z), V(r, r, r), C(c), seg);
    static void S(double x, double y, double z, double w, double h, double d, double r, string c, int seg = 2) => m.Soft(V(x, y, z), V(w, h, d), (float)r, C(c), seg);

    /// <summary>Trubka: nuqtalar x,y,z uchliklari.</summary>
    static void T(double r, string c, params double[] p) => T2(r, r, c, p);
    static void T2(double r0, double r1, string c, params double[] p)
    {
        var path = new Vector3[p.Length / 3];
        for (int i = 0; i < path.Length; i++) path[i] = V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
        m.Tube(path, (float)r0, (float)r1, C(c), r0 > 0.1 ? 14 : r0 > 0.035 ? 10 : 7, path.Length == 2 ? 1 : 6);
    }

    /// <summary>Aylanma shakl: radius, balandlik juftliklari, tepadan pastga.</summary>
    static void L(string c, params double[] p) => L(32, c, p);
    static void L(int seg, string c, params double[] p)
    {
        var pts = new Vector2[p.Length / 2];
        var col = new Color[pts.Length];
        for (int i = 0; i < pts.Length; i++) { pts[i] = new Vector2((float)p[i * 2], (float)p[i * 2 + 1]); col[i] = C(c); }
        m.Lathe(Vector3.zero, pts, col, seg);
    }

    /// <summary>Aylanma shakl, profili silliqlangan (tomchi, shisha, ko'za).</summary>
    static void Ls(string c, params double[] p)
    {
        var b = new List<double>();
        int n = p.Length / 2;
        for (int i = 0; i < n - 1; i++)
            for (int k = 0; k < 5; k++)
            {
                double t = k / 5.0;
                for (int d = 0; d < 2; d++)
                {
                    double q0 = p[Math.Max(i - 1, 0) * 2 + d], q1 = p[i * 2 + d], q2 = p[(i + 1) * 2 + d], q3 = p[Math.Min(i + 2, n - 1) * 2 + d];
                    double v = 0.5 * (2 * q1 + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (3 * q1 - q0 - 3 * q2 + q3) * t * t * t);
                    b.Add(d == 0 ? Math.Max(0, v) : v);
                }
            }
        b.Add(p[n * 2 - 2]); b.Add(p[n * 2 - 1]);
        L(40, c, b.ToArray());
    }

    static void Dome(double r, string c)
    {
        var p = new double[26];
        for (int i = 0; i <= 12; i++) { p[i * 2] = r * Math.Sin(Math.PI / 24 * i); p[i * 2 + 1] = r * Math.Cos(Math.PI / 24 * i); }
        L(44, c, p);
    }

    /// <summary>Qirrasi yumaloq silindr, o'qi Y bo'ylab.</summary>
    static void Cyl(double x, double y, double z, double r, double h, string c, double e = 0.03, int seg = 30)
    {
        h /= 2;
        In(x, y, z, 0, 0, 0, 1, () => L(seg, c, 0, h, r - e, h, r - e * 0.3, h - e * 0.3, r, h - e, r, -h + e, r - e * 0.3, -h + e * 0.3, r - e, -h, 0, -h));
    }

    /// <summary>Old tomonga qaragan disk (o'qi Z bo'ylab).</summary>
    static void Disc(double x, double y, double z, double r, double h, string c, double e = 0.03, int seg = 32) => In(x, y, z, 90, 0, 0, 1, () => Cyl(0, 0, 0, r, h, c, e, seg));

    static void Ring(double x, double y, double z, double r, double t, string c) => In(x, y, z, 0, 0, 0, 1, () => m.Torus((float)r, (float)t, C(c), 36, 10));

    static List<Vector2> Pts(double[] p, double round = 0)
    {
        var a = new List<Vector2>();
        for (int i = 0; i < p.Length; i += 2) a.Add(new Vector2((float)p[i], (float)p[i + 1]));
        if (round <= 0) return a;
        var b = new List<Vector2>();
        for (int i = 0; i < a.Count; i++)
        {
            Vector2 q = a[i], u = a[(i + a.Count - 1) % a.Count] - q, w = a[(i + 1) % a.Count] - q;
            u = u.normalized * Mathf.Min((float)round, u.magnitude * 0.48f);
            w = w.normalized * Mathf.Min((float)round, w.magnitude * 0.48f);
            for (int k = 0; k <= 4; k++) { float t = k / 4f; b.Add(q + u * (1 - t) * (1 - t) + w * t * t); }
        }
        return b;
    }

    /// <summary>Qalin tekis shakl: x,y juftliklari, burchaklari round bilan yumaloqlanadi.</summary>
    static void X(double depth, string c, double round, params double[] p) => m.Extrude(Pts(p, round), (float)depth, (float)Math.Min(depth * 0.35, 0.07), C(c));
    static void XAt(double x, double y, double z, double depth, string c, double round, params double[] p) => In(x, y, z, 0, 0, 0, 1, () => X(depth, c, round, p));

    static double[] Arc(double cx, double cy, double rx, double ry, double from, double to, int n)
    {
        var p = new double[(n + 1) * 2];
        for (int i = 0; i <= n; i++) { double a = (from + (to - from) * i / n) * Math.PI / 180; p[i * 2] = cx + Math.Cos(a) * rx; p[i * 2 + 1] = cy + Math.Sin(a) * ry; }
        return p;
    }

    static double[] Join(params double[][] a) { var l = new List<double>(); foreach (var x in a) l.AddRange(x); return l.ToArray(); }

    /// <summary>Yoy bo'ylab trubka (z tekisligida).</summary>
    static void ArcT(double r, string c, double cx, double cy, double z, double rad, double from, double to, int n = 10)
    {
        var a = Arc(cx, cy, rad, rad, from, to, n);
        var p = new double[a.Length / 2 * 3];
        for (int i = 0; i < a.Length / 2; i++) { p[i * 3] = a[i * 2]; p[i * 3 + 1] = a[i * 2 + 1]; p[i * 3 + 2] = z; }
        var path = new Vector3[p.Length / 3];
        for (int i = 0; i < path.Length; i++) path[i] = V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
        m.Tube(path, (float)r, (float)r, C(c), r > 0.1 ? 14 : 10, 3);
    }

    static void Heart(double x, double y, double z, double s, double thick, string c)
    {
        var p = new List<Vector2>();
        for (int i = 0; i < 40; i++)
        {
            float t = i * Mathf.PI * 2 / 40, sn = Mathf.Sin(t);
            p.Add(new Vector2(16 * sn * sn * sn, 13 * Mathf.Cos(t) - 5 * Mathf.Cos(2 * t) - 2 * Mathf.Cos(3 * t) - Mathf.Cos(4 * t) + 2) / 17 * (float)s);
        }
        In(x, y, z, 0, 0, 0, 1, () => m.Puff(p, (float)thick, C(c)));
    }

    static void Star(double x, double y, double z, double r, double thick, string c)
    {
        var p = new double[20];
        for (int i = 0; i < 10; i++) { double a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 == 0 ? r : r * 0.5; p[i * 2] = Math.Cos(a) * q; p[i * 2 + 1] = Math.Sin(a) * q; }
        In(x, y, z, 0, 0, 0, 1, () => m.Puff(Pts(p, r * 0.12), (float)thick, C(c)));
    }

    // ---- Yo'g'on harf va raqamlar: har biri chiziqlardan iborat, balandligi 1 ----

    static readonly Dictionary<char, string> glyphs = new Dictionary<char, string>
    {
        ['0'] = "0 .5 -.22 .34 -.28 0 -.22 -.34 0 -.5 .22 -.34 .28 0 .22 .34 0 .5",
        ['1'] = "-.18 .28 .06 .5|.06 .5 .06 -.5",
        ['2'] = "-.26 .24 -.14 .45 .1 .48 .26 .28 .17 .02 -.27 -.5|-.27 -.5 .28 -.5",
        ['3'] = "-.24 .38 0 .5 .24 .32 .16 .08 -.04 .03|-.04 .03 .2 -.03 .28 -.24 .18 -.44 -.04 -.5 -.27 -.36",
        ['4'] = ".08 .5 -.29 -.18|-.29 -.18 .3 -.18|.12 .12 .12 -.5",
        ['5'] = ".24 .5 -.2 .5|-.2 .5 -.24 .04|-.24 .04 .02 .13 .26 -.02 .27 -.3 .08 -.49 -.26 -.4",
        ['6'] = ".18 .5 -.08 .32 -.25 0 -.26 -.28 -.1 -.48 .13 -.47 .27 -.28 .23 -.06 .04 .06 -.16 0 -.26 -.2",
        ['7'] = "-.27 .5 .28 .5|.28 .5 -.06 -.5",
        ['8'] = "0 .5 -.2 .42 -.23 .24 -.12 .07 0 .03 .12 .07 .23 .24 .2 .42 0 .5|0 .03 -.2 -.05 -.28 -.25 -.2 -.44 0 -.5 .2 -.44 .28 -.25 .2 -.05 0 .03",
        ['9'] = "-.18 -.5 .08 -.32 .25 0 .26 .28 .1 .48 -.13 .47 -.27 .28 -.23 .06 -.04 -.06 .16 0 .26 .2",
        ['A'] = "-.32 -.5 0 .5|0 .5 .32 -.5|-.2 -.14 .2 -.14",
        ['B'] = "-.24 .5 -.24 -.5|-.24 .5 .04 .5 .2 .4 .2 .16 .04 .04 -.24 .04|-.24 .04 .08 .04 .28 -.1 .28 -.36 .08 -.5 -.24 -.5",
        ['C'] = ".28 .34 .06 .5 -.2 .38 -.29 0 -.2 -.38 .06 -.5 .28 -.34",
        ['E'] = ".24 .5 -.22 .5|-.22 .5 -.22 -.5|-.22 -.5 .24 -.5|-.22 .02 .16 .02",
        ['H'] = "-.25 .5 -.25 -.5|.25 .5 .25 -.5|-.25 0 .25 0",
        ['I'] = "0 .5 0 -.5",
        ['K'] = "-.22 .5 -.22 -.5|.26 .5 -.2 -.04|-.08 .08 .28 -.5",
        ['L'] = "-.2 .5 -.2 -.5|-.2 -.5 .26 -.5",
        ['M'] = "-.32 -.5 -.32 .5|-.32 .5 0 -.05|0 -.05 .32 .5|.32 .5 .32 -.5",
        ['N'] = "-.26 -.5 -.26 .5|-.26 .5 .26 -.5|.26 -.5 .26 .5",
        ['O'] = "0 .5 -.24 .36 -.31 0 -.24 -.36 0 -.5 .24 -.36 .31 0 .24 .36 0 .5",
        ['P'] = "-.22 .5 -.22 -.5|-.22 .5 .08 .5 .26 .36 .26 .12 .08 -.02 -.22 -.02",
        ['S'] = ".25 .34 .06 .5 -.2 .42 -.22 .16 0 .02 .22 -.12 .24 -.36 .02 -.5 -.27 -.36",
        ['T'] = "-.3 .5 .3 .5|0 .5 0 -.5",
        ['X'] = "-.27 .5 .27 -.5|.27 .5 -.27 -.5",
        ['Z'] = "-.26 .5 .26 .5|.26 .5 -.27 -.5|-.27 -.5 .28 -.5",
        ['?'] = "-.26 .26 -.14 .46 .1 .48 .26 .3 .18 .08 .02 -.04 0 -.2",
        ['$'] = ".25 .3 .06 .42 -.2 .36 -.22 .14 0 .02 .22 -.1 .24 -.32 .02 -.42 -.27 -.3|0 .6 0 -.6",
        ['+'] = "-.28 0 .28 0|0 .28 0 -.28",
    };

    static void G(string text, double x, double y, double z, double h, double r, string c, double step = 0.78)
    {
        for (int n = 0; n < text.Length; n++)
        {
            if (!glyphs.TryGetValue(text[n], out var g)) continue;
            double ox = x + (n - (text.Length - 1) * 0.5) * step * h;
            foreach (var line in g.Split('|'))
            {
                var q = line.Split(' ');
                var p = new double[q.Length / 2 * 3];
                for (int i = 0; i < q.Length / 2; i++)
                {
                    p[i * 3] = ox + h * double.Parse(q[i * 2], System.Globalization.CultureInfo.InvariantCulture);
                    p[i * 3 + 1] = y + h * double.Parse(q[i * 2 + 1], System.Globalization.CultureInfo.InvariantCulture);
                    p[i * 3 + 2] = z;
                }
                T(r, c, p);
            }
        }
    }
}
