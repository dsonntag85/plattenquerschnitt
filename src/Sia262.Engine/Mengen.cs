namespace Sia262.Engine;

/// <summary>
/// Mengenaufstellung: Betonkubatur und Stahltonnage.
/// Einheiten: Fläche [m²], Dicke [mm], Kubatur [m³], Bewehrungsgehalt [kg/m³], Tonnage [kg].
/// </summary>
public static class Mengen
{
    /// <summary>Betonkubatur = Fläche·Dicke = A·h/1000 [m³].</summary>
    /// <example>A = 50 m², h = 200 mm → 10.00 m³</example>
    public static double BetonKubatur(double flaecheM2, double hMm) => flaecheM2 * hMm / 1000.0;

    /// <summary>Stahltonnage = Bewehrungsgehalt·Kubatur [kg].</summary>
    /// <example>Gehalt = 82.3 kg/m³, Kubatur = 10 m³ → 823 kg</example>
    public static double Tonnage(double gehaltKgM3, double kubaturM3) => gehaltKgM3 * kubaturM3;
}
