namespace Sia262.Engine;

/// <summary>
/// Biegewiderstand GZT: Nutzlängen d, Hebelarme z und Momente m_Rd der zwei Bewehrungslagen.
/// Norm: SIA 262:2025 (Fundstellen: docs/normgrundlagen.md).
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

    /// <summary>
    /// m_Rd,GZG nach elastischem Zustand II mit dreieckiger Beton-Druckzone.
    /// alpha_e = E_s/E_cm, rho = A_s/(b·d), x nach der quadratischen Gleichung,
    /// z = d - x/3 und m_Rd,GZG = sigma_s,adm·A_s·z/10⁶ [kNm/m].
    /// </summary>
    public static MChi.GzgZustandIiResultat MrdGzgZustandIi(double h, double cv, double ds, double s, double fcd, double fctm, double fyk, double wNom, bool zweiteLage, double es = 205000)
    {
        double sigmaSAds = Mindestbewehrung.SigmaSAdm(fyk, es, fctm, wNom, ds);
        double d = zweiteLage ? Dy(h, cv, ds) : Dx(h, cv, ds);
        var lagen = new List<Bewehrungslage> { new Bewehrungslage(1, ds, h - d, false) };
        var material = new BetonMaterialien(Fcd: fcd, Fct: fctm, Fsd: fyk, Es: es, Phi: 0, EpsCs: 0);
        var r = MChi.GzgZustandIi(s, h, lagen, material, sigmaSAds);
        return r with { M = r.M * 1000.0 / s, MRd = r.MRd * 1000.0 / s, As = r.As * 1000.0 / s };
    }

    /// <summary>
    /// m_Rd,GZG aus der M-χ-Beziehung als Vergleich für eine Bewehrungsrichtung (1. Lage = x, 2. Lage = y).
    /// σ_s,adm aus dem Rissbreiten-Nachweis (Mindestbewehrung.SigmaSAdm); Stahl im GZG mit fSk = f_yk (γ_s = 1.0).
    /// Rechnung als Einzelstab-Streifen b = s mit einer Lage; M und M_Rd werden auf 1 m Breite umgerechnet [kNm/m].
    /// Z [mm], X [mm], ChiProMeter [1/m], SigmaS und EpsS bleiben unverändert.
    /// </summary>
    /// <example>P1: h = 200, c_v = 30, Φ = 10, s = 150, f_cd = 16.5, f_ctm = 2.6, f_yk = 500, w_nom = 0.5
    /// → x (1. Lage, d_x = 165): m_Rd,GZG,x = 38.48 kNm/m bei σ_s,adm = 489.7 MPa</example>
    public static MChi.MomentBeiSigmaSResultat MrdGzg(double h, double cv, double ds, double s, double fcd, double fctm, double fyk, double wNom, bool zweiteLage, double es = 205000)
    {
        double sigmaSAds = Mindestbewehrung.SigmaSAdm(fyk, es, fctm, wNom, ds);
        double d = zweiteLage ? Dy(h, cv, ds) : Dx(h, cv, ds);
        var lagen = new List<Bewehrungslage> { new Bewehrungslage(1, ds, h - d, false) };
        var material = new BetonMaterialien(Fcd: fcd, Fct: fctm, Fsd: fyk / 1.15, Es: es, Phi: 0, EpsCs: 0);
        var r = MChi.MomentBeiStahlspannung(s, h, lagen, material, sigmaSAds, fSk: fyk);
        return r with { M = r.M * 1000.0 / s, MRd = r.MRd * 1000.0 / s };
    }
}
