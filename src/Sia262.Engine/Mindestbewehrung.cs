namespace Sia262.Engine;

/// <summary>
/// Mindestbewehrung für zentrischen Zug (GZG, Rissbreitenbegrenzung).
/// Norm: SIA 262:2025 Ziff. 4.4.1.3 (Gl. 99/100), Gl. (102), Ziff. 4.4.2.3.7.
/// a_s,Riss und a_s,Fliess sind Gleichgewichts-Herleitungen; die Norm definiert sie nicht explizit.
/// </summary>
public static class Mindestbewehrung
{
    /// <summary>Vorhandene Bewehrung a_s,vorh = (π·Φ²/4)·(1000/s) [cm²/m].</summary>
    /// <param name="ds">Stabdurchmesser Φ [mm]</param>
    /// <param name="s">Teilung [mm]</param>
    public static double AsVorh(double ds, double s) => Math.PI * Math.Pow(ds / 2.0, 2) / 100.0 * (1000.0 / s);

    /// <summary>Effektive Betonzugfestigkeit f_ct,eff = k_t·f_ctm [MPa] (SIA 262 4.4.1.3, Gl. 99).</summary>
    public static double FctEff(double fctm, double kt) => kt * fctm;

    /// <summary>Zulässige Stahlspannung σ_s,adm = min(f_yk ; √(9·E_s·f_ctm·w_nom/Φ)) [MPa] (Gl. 102).</summary>
    public static double SigmaSAdm(double fyk, double es, double fctm, double wNom, double ds)
        => Math.Min(fyk, Math.Sqrt(9.0 * es * fctm * wNom / ds));

    /// <summary>Abminderungsfaktor k_t,Riss = 1/(1+0.5·t) mit t = min(h;500 mm) in m (zentrischer Zug, 4.4.2.3.7).</summary>
    public static double KtRiss(double h) => 1.0 / (1.0 + 0.5 * Math.Min(h, 500.0) / 1000.0);

    /// <summary>Abminderungsfaktor k_t,Fliess = 1/(1+0.5·t) mit t = h in m (Gesamtquerschnitt).</summary>
    public static double KtFliess(double h) => 1.0 / (1.0 + 0.5 * h / 1000.0);

    /// <summary>Wirksame Zugzone für zentrischen Zug h_eff = min(h;500 mm) [mm] (4.4.2.3.7).</summary>
    public static double HeffZentrisch(double h) => Math.Min(h, 500.0);

    /// <summary>a_s,Riss = (f_ct,eff,Riss/σ_s,adm)·h_eff·10 [cm²/m] (Gleichgewichts-Herleitung).</summary>
    public static double AsRiss(double fctEffRiss, double sigmaSAdm, double heff)
        => (fctEffRiss / sigmaSAdm) * heff * 10.0;

    /// <summary>a_s,Fliess = (f_ct,eff,Fliess/f_yk)·h·10 [cm²/m] (Gesamtquerschnitt, Gleichgewichts-Herleitung).</summary>
    public static double AsFliess(double fctEffFliess, double fyk, double h)
        => (fctEffFliess / fyk) * h * 10.0;

    /// <summary>Erforderliche Mindestbewehrung a_s,erf = max(a_s,Riss ; a_s,Fliess) [cm²/m].</summary>
    public static double AsErf(double asRiss, double asFliess) => Math.Max(asRiss, asFliess);

    /// <summary>Ausnutzung = a_s,erf / a_s,vorh [-] (1.0 = 100 %).</summary>
    public static double Ausnutzung(double asErf, double asVorh) => asErf / asVorh;
}
