using System;
using System.Collections.Generic;

public static partial class Models
{
    /// <summary>Hamma guruhlar; yangi model qo'shish uchun uni shu guruhlardan biriga yozish kifoya.</summary>
    static IEnumerable<Dictionary<string, Action>> Groups => new[] { group1, group2, group3, group4 };

    public static IEnumerable<string> GroupNames(int n)
    {
        int i = 0;
        foreach (var g in Groups) if (++i == n) return g.Keys;
        return new string[0];
    }
}
