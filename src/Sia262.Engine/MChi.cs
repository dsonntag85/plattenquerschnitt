namespace Sia262.Engine;

/// <summary>Diskrete Bewehrungslage. Oben: d = Abstand; Unten: d = h - Abstand.</summary>
public record Bewehrungslage(int Anzahl, double Ds, double Abstand, bool Oben)
{
    /// <summary>Lagedistanz d [mm] vom oberen Querschnittsrand.</summary>
    public double D(double h) => Oben ? Abstand : h - Abstand;

    /// <summary>Querschnittsflaeche der Lage A_s = n·π·d_s²/4 [mm²].</summary>
    public double As => Anzahl * Math.PI * Ds * Ds / 4.0;
}

/// <summary>Baustoffkennwerte. Langzeit: Phi > 0 und EpsCs < 0; Kurzzeit: Phi = 0, EpsCs = 0.</summary>
public record BetonMaterialien(double Fcd, double Fct, double Fsd, double Es, double Phi, double EpsCs)
{
    /// <summary>f_ck = 1.5·f_cd [N/mm²].</summary>
    public double Fck => 1.5 * Fcd;

    /// <summary>f_cm = f_ck + 8 [N/mm²].</summary>
    public double Fcm => Fck + 8.0;

    /// <summary>E_cm = 10000·f_cm^(1/3) [N/mm²].</summary>
    public double Ecm => 10000.0 * Math.Pow(Fcm, 1.0 / 3.0);

    /// <summary>Effektiver Betonmodul E_c,eff = E_cm/(1+φ) [N/mm²].</summary>
    public double Eceff => Ecm / (1.0 + Phi);
}

/// <summary>Ergebnisse von Zustand I (ungerissener Querschnitt) und Rissmoment.</summary>
public record ZustandIResultat(double Ai, double Zsi, double Ii, double Wiu, double Eceff, double Mcr, double ChiIcr);

/// <summary>
/// Momenten-Krümmungs-Beziehung (M-χ) nach SIA 262 / Zilch &amp; Zehetmaier.
/// Spec: docs/m-k-beziehung.md. Normalkraft N_Ed = 0 (reine Biegung).
/// </summary>
public static class MChi
{
    /// <summary>
    /// Schritt 1: Ideelle Querschnittswerte und Rissmoment des ungerissenen Zustands I.
    /// α_e = E_s/E_c,eff; A_i, z_s,i, I_i, W_iu; M_cr = (f_ct - σ_c,cs)·W_iu/10⁶ [kNm];
    /// χ_I,cr = M_cr·10⁶/(E_c,eff·I_i)·1000 [1/m].
    /// </summary>
    public static ZustandIResultat ZustandI(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material)
    {
        double alphaE = material.Es / material.Eceff;

        double ai = b * h;
        double zzaehler = b * h * (h / 2.0);
        foreach (var lage in lagen)
        {
            ai += (alphaE - 1.0) * lage.As;
            zzaehler += (alphaE - 1.0) * lage.As * lage.D(h);
        }
        double zsi = zzaehler / ai;

        double ii = b * Math.Pow(h, 3) / 12.0 + b * h * Math.Pow(h / 2.0 - zsi, 2);
        foreach (var lage in lagen)
        {
            ii += (alphaE - 1.0) * lage.As * Math.Pow(lage.D(h) - zsi, 2);
        }

        double wiu = ii / (h - zsi);

        // Kurzzeit (EpsCs = 0): kein Schwindzwang, σ_c,cs = 0; N_Ed = 0.
        double sigCs = 0.0;
        double mcr = (material.Fct - sigCs) * wiu / 1e6;
        double chiIcr = (mcr * 1e6) / (material.Eceff * ii) * 1000.0;

        return new ZustandIResultat(ai, zsi, ii, wiu, material.Eceff, mcr, chiIcr);
    }
}
