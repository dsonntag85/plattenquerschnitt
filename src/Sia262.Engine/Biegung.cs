namespace Sia262.Engine;

/// <summary>
/// Biegewiderstand GZT: Nutzlängen d, Hebelarme z und Momente m_Rd der zwei Bewehrungslagen.
/// Norm: SIA 262:2025 (exakte Fundstellen werden bei Implementierung ergänzt).
/// </summary>
public static class Biegung
{
    /// <summary>Nutzlänge 1. Lage d_x = h - c_v - 0.5·Φ [mm].</summary>
    /// <example>h = 200, c_v = 30, Φ = 10 → 165 mm</example>
    public static double Dx(double h, double cv, double ds) => h - cv - 0.5 * ds;

    /// <summary>Nutzlänge 2. Lage d_y = h - c_v - 1.5·Φ [mm].</summary>
    /// <example>h = 200, c_v = 30, Φ = 10 → 155 mm</example>
    public static double Dy(double h, double cv, double ds) => h - cv - 1.5 * ds;

    /// <summary>Hebelarm 1. Lage z_x = d_x - 0.5·(a_s,vorh·100·f_yd/(1000·f_cd)) [mm].</summary>
    /// <example>d_x = 165, a_s,vorh = 5.24 cm²/m, f_yd = 435, f_cd = 16.5 → 158.1 mm</example>
    public static double Zx(double dx, double asVorh, double fyd, double fcd)
        => dx - 0.5 * (asVorh * 100.0 * fyd / (1000.0 * fcd));

    /// <summary>Hebelarm 2. Lage z_y = d_y - 0.5·(a_s,vorh·100·f_yd/(1000·f_cd)) [mm].</summary>
    /// <example>d_y = 155, a_s,vorh = 5.24 cm²/m, f_yd = 435, f_cd = 16.5 → 148.1 mm</example>
    public static double Zy(double dy, double asVorh, double fyd, double fcd)
        => dy - 0.5 * (asVorh * 100.0 * fyd / (1000.0 * fcd));

    /// <summary>Biegewiderstand m_Rd = a_s,vorh·100·f_yd·z/10⁶ [kNm/m].</summary>
    /// <example>a_s,vorh = 5.24 cm²/m, f_yd = 435, z_x = 158.1 → 36.0 kNm/m</example>
    public static double MRd(double asVorh, double fyd, double z) => asVorh * 100.0 * fyd * z / 1e6;
}
