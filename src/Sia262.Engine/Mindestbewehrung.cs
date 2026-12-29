namespace Sia262.Engine;

/// <summary>
/// Mindestbewehrung nach SIA 262:2025 (GZG): vorhandene und erforderliche Bewehrung.
/// Norm: SIA 262:2025 (exakte Fundstellen werden bei Implementierung ergänzt).
/// </summary>
public static class Mindestbewehrung
{
    /// <summary>Vorhandene Bewehrung a_s,vorh = (π·Φ²/4)·(1000/s) [cm²/m].</summary>
    /// <param name="ds">Stabdurchmesser Φ [mm]</param>
    /// <param name="s">Teilung [mm]</param>
    /// <example>Φ = 10 mm, s = 150 mm → 5.24 cm²/m</example>
    public static double AsVorh(double ds, double s) => Math.PI * Math.Pow(ds / 2.0, 2) / 100.0 * (1000.0 / s);

    /// <summary>Effektive Betonzugfestigkeit f_ct,eff = f_ctm·k_s·Reduktionsfaktor [MPa].</summary>
    /// <example>f_ctm = 2.9, k_s = 1.0, Reduktionsfaktor = 0.8 → 2.32 MPa</example>
    public static double FctEff(double fctm, double ks, double reduktionsFaktor = 1.0) => fctm * ks * reduktionsFaktor;

    /// <summary>Zulässige Stahlspannung aus Rissbreiten-Nachweis σ_s,adm = min(f_yk ; √(9·E_s·f_ctm·w_nom/Φ)) [MPa].</summary>
    /// <example>f_yk = 500, E_s = 205'000, f_ctm = 2.6, w_nom = 0.5, Φ = 10 → 489.7 MPa</example>
    public static double SigmaSAdm(double fyk, double es, double fctm, double wNom, double ds)
        => Math.Min(fyk, Math.Sqrt(9.0 * es * fctm * wNom / ds));

    /// <summary>Zwangbeiwert Randzone k_t,Rand = 1/(1+0.5·min(h,500)/1000) [-].</summary>
    /// <example>h = 200 mm → 0.909</example>
    public static double KtRand(double h) => 1.0 / (1.0 + 0.5 * Math.Min(h, 500.0) / 1000.0);

    /// <summary>Effektive Randzonenhöhe h_eff,Seite = min(h/2 ; 250) [mm].</summary>
    /// <example>h = 200 mm → 100 mm</example>
    public static double HeffSeite(double h) => Math.Min(h / 2.0, 250.0);

    /// <summary>Mindestbewehrung aus Rissbreiten-Nachweis a_s,Riss = (k_t,Rand·f_ct,eff/σ_s,adm)·h_eff,Seite·10 [cm²/m].</summary>
    /// <example>k_t,Rand = 0.909, f_ct,eff = 2.60, σ_s,adm = 489.7, h_eff = 100 → 4.83 cm²/m</example>
    public static double AsRiss(double ktRand, double fctEff, double sigmaSAdm, double heffSeite)
        => (ktRand * fctEff / sigmaSAdm) * heffSeite * 10.0;

    /// <summary>Zwangbeiwert voller Querschnitt k_t,voll = 1/(1+0.5·h/1000) [-].</summary>
    /// <example>h = 200 mm → 0.909</example>
    public static double KtVoll(double h) => 1.0 / (1.0 + 0.5 * h / 1000.0);

    /// <summary>Mindestbewehrung aus Fliessgrenze a_s,Fliess = (k_t,voll·f_ct,eff/f_yk)·(h/2)·10 [cm²/m].</summary>
    /// <example>k_t,voll = 0.909, f_ct,eff = 2.60, f_yk = 500, h = 200 → 4.73 cm²/m</example>
    public static double AsFliess(double ktVoll, double fctEff, double fyk, double h)
        => (ktVoll * fctEff / fyk) * (h / 2.0) * 10.0;

    /// <summary>Erforderliche Mindestbewehrung a_s,erf = max(a_s,Riss ; a_s,Fliess) [cm²/m].</summary>
    /// <example>a_s,Riss = 4.83, a_s,Fliess = 4.73 → 4.83 cm²/m</example>
    public static double AsErf(double asRiss, double asFliess) => Math.Max(asRiss, asFliess);

    /// <summary>Ausnutzung = a_s,erf / a_s,vorh [-] (1.0 = 100 %).</summary>
    /// <example>a_s,erf = 4.83, a_s,vorh = 5.24 → 0.92 (92 %)</example>
    public static double Ausnutzung(double asErf, double asVorh) => asErf / asVorh;
}
