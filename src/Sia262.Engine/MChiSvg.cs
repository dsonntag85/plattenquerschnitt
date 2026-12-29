using System.Globalization;
using System.Text;

namespace Sia262.Engine;

/// <summary>
/// SVG-Darstellung der M-χ-Kurve nach SIA 262 / Zilch &amp; Zehetmaier.
/// Dependency-frei: das SVG kann im Statikbericht/PDF und im Frontend eingebettet werden.
/// </summary>
public static class MChiSvg
{
    private const double RandLinks = 70;
    private const double RandRechts = 20;
    private const double RandOben = 46;
    private const double RandUnten = 56;

    private static string F(double v) => v.ToString("0.###", CultureInfo.InvariantCulture);

    private static string Escape(string s) => s.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;");

    /// <summary>SVG-Tiefstellung: Basis + tspan mit relativer Basislinienverschiebung.</summary>
    private static string Sub(string basis, string tief) => basis + "<tspan dy=\"3\" font-size=\"9\">" + tief + "</tspan>";

    /// <summary>
    /// Erzeugt ein SVG-Diagramm der M-χ-Kurve (χ [1/m] über M) mit markierten Kennpunkten:
    /// Rissmoment M_cr, Fliesspunkt M_y (falls vorhanden) und Bruchpunkt M_Rd.
    /// Optional kann die nackte Zustand-II-Kurve (χ_II) gestrichelt eingezeichnet werden.
    /// mFaktor skaliert die Momente für die Darstellung (z. B. 1000/s für [kNm/m] bei einem
    /// Einzelstab-Streifen b = s); mAchse ist das Label der M-Achse.
    /// </summary>
    public static string KurveAlsSvg(
        MChi.MChiErgebnis ergebnis,
        MChi.MChiKurve? nackteKurve = null,
        double breite = 640,
        double hoehe = 420,
        string titel = "M-χ-Beziehung",
        double mFaktor = 1.0,
        string mAchse = "M [kNm]")
    {
        double plotW = breite - RandLinks - RandRechts;
        double plotH = hoehe - RandOben - RandUnten;

        double maxChi = ergebnis.Punkte.Select(p => p.ChiProMeter)
            .Concat(nackteKurve?.Punkte.Select(p => p.ChiProMeter) ?? Enumerable.Empty<double>())
            .Concat(new[] { ergebnis.ChiU })
            .DefaultIfEmpty(1.0).Max();
        if (maxChi <= 0.0) maxChi = 1.0;
        maxChi *= 1.05;

        double maxMRoh = ergebnis.Punkte.Select(p => p.M)
            .Concat(nackteKurve?.Punkte.Select(p => p.M) ?? Enumerable.Empty<double>())
            .Concat(new[] { ergebnis.MRd, ergebnis.Mcr })
            .DefaultIfEmpty(1.0).Max();
        double maxM = maxMRoh * mFaktor * 1.05;
        if (maxM <= 0.0) maxM = 1.0;

        double X(double chi) => RandLinks + chi / maxChi * plotW;
        double YSkaliert(double mSkaliert) => RandOben + plotH - mSkaliert / maxM * plotH;
        double Y(double m) => YSkaliert(m * mFaktor);

        var sb = new StringBuilder();
        sb.AppendLine($"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{F(breite)}\" height=\"{F(hoehe)}\" viewBox=\"0 0 {F(breite)} {F(hoehe)}\" font-family=\"Arial, sans-serif\">");
        sb.AppendLine("<rect width=\"100%\" height=\"100%\" fill=\"white\"/>");
        sb.AppendLine($"<text x=\"{F(RandLinks)}\" y=\"24\" font-size=\"16\" font-weight=\"bold\">{Escape(titel)}</text>");

        for (int i = 0; i <= 5; i++)
        {
            double chiTick = maxChi * i / 5.0;
            double mTick = maxM * i / 5.0;
            double gx = X(chiTick);
            double gy = YSkaliert(mTick);
            sb.AppendLine($"<line x1=\"{F(gx)}\" y1=\"{F(RandOben)}\" x2=\"{F(gx)}\" y2=\"{F(RandOben + plotH)}\" stroke=\"#e6e6e6\"/>");
            sb.AppendLine($"<line x1=\"{F(RandLinks)}\" y1=\"{F(gy)}\" x2=\"{F(RandLinks + plotW)}\" y2=\"{F(gy)}\" stroke=\"#e6e6e6\"/>");
            sb.AppendLine($"<text x=\"{F(gx)}\" y=\"{F(RandOben + plotH + 18)}\" font-size=\"11\" text-anchor=\"middle\">{F(chiTick)}</text>");
            sb.AppendLine($"<text x=\"{F(RandLinks - 8)}\" y=\"{F(gy + 4)}\" font-size=\"11\" text-anchor=\"end\">{F(mTick)}</text>");
        }

        sb.AppendLine($"<line x1=\"{F(RandLinks)}\" y1=\"{F(RandOben + plotH)}\" x2=\"{F(RandLinks + plotW)}\" y2=\"{F(RandOben + plotH)}\" stroke=\"#333\"/>");
        sb.AppendLine($"<line x1=\"{F(RandLinks)}\" y1=\"{F(RandOben)}\" x2=\"{F(RandLinks)}\" y2=\"{F(RandOben + plotH)}\" stroke=\"#333\"/>");
        sb.AppendLine($"<text x=\"{F(RandLinks + plotW / 2)}\" y=\"{F(hoehe - 12)}\" font-size=\"13\" text-anchor=\"middle\">χ [1/m]</text>");
        sb.AppendLine($"<text x=\"16\" y=\"{F(RandOben + plotH / 2)}\" font-size=\"13\" text-anchor=\"middle\" transform=\"rotate(-90 16 {F(RandOben + plotH / 2)})\">{Escape(mAchse)}</text>");

        if (nackteKurve is not null)
        {
            string ptsNackt = string.Join(" ", nackteKurve.Punkte.Select(p => $"{F(X(p.ChiProMeter))},{F(Y(p.M))}"));
            sb.AppendLine($"<polyline points=\"{ptsNackt}\" fill=\"none\" stroke=\"#999\" stroke-width=\"1.5\" stroke-dasharray=\"5 4\"/>");
        }

        string pts = string.Join(" ", ergebnis.Punkte.Select(p => $"{F(X(p.ChiProMeter))},{F(Y(p.M))}"));
        sb.AppendLine($"<polyline points=\"{pts}\" fill=\"none\" stroke=\"#1f77b4\" stroke-width=\"2.5\"/>");

        double legendX = RandLinks + plotW - 200;
        double legendY = RandOben + plotH - 36;
        sb.AppendLine($"<line x1=\"{F(legendX)}\" y1=\"{F(legendY)}\" x2=\"{F(legendX + 24)}\" y2=\"{F(legendY)}\" stroke=\"#1f77b4\" stroke-width=\"2.5\"/>");
        sb.AppendLine($"<text x=\"{F(legendX + 30)}\" y=\"{F(legendY + 4)}\" font-size=\"12\">M-χ (mit Tension Stiffening)</text>");
        if (nackteKurve is not null)
        {
            double ly = legendY + 18;
            sb.AppendLine($"<line x1=\"{F(legendX)}\" y1=\"{F(ly)}\" x2=\"{F(legendX + 24)}\" y2=\"{F(ly)}\" stroke=\"#999\" stroke-width=\"1.5\" stroke-dasharray=\"5 4\"/>");
            sb.AppendLine($"<text x=\"{F(legendX + 30)}\" y=\"{F(ly + 4)}\" font-size=\"12\">χ<tspan dy=\"3\" font-size=\"9\">II</tspan><tspan dy=\"-3\"> (nackt)</tspan></text>");
        }

        void Marker(double chi, double m, string label, string farbe)
        {
            sb.AppendLine($"<circle cx=\"{F(X(chi))}\" cy=\"{F(Y(m))}\" r=\"5\" fill=\"{farbe}\"/>");
            sb.AppendLine($"<text x=\"{F(X(chi) + 8)}\" y=\"{F(Y(m) - 10)}\" font-size=\"12\" fill=\"{farbe}\">{label}</text>");
        }

        Marker(ergebnis.ChiCr, ergebnis.Mcr, Sub("M", "cr"), "#2ca02c");
        if (ergebnis.Fliesspunkt is not null && !double.IsNaN(ergebnis.My))
            Marker(ergebnis.ChiY, ergebnis.My, Sub("M", "y"), "#ff7f0e");
        Marker(ergebnis.ChiU, ergebnis.MRd, Sub("M", "Rd"), "#d62728");

        sb.AppendLine("</svg>");
        return sb.ToString();
    }
}
