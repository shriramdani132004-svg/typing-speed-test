// Custom HTML5 Canvas Chart Renderer for WPM & Raw WPM Timeline
class PerformanceChart {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
  }

  render(timelineData) {
    if (!this.canvas || !this.ctx || !timelineData || timelineData.length === 0) return;

    // Handle high DPI displays (Retina)
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 25, right: 30, bottom: 35, left: 45 };

    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    this.ctx.clearRect(0, 0, width, height);

    // Compute bounds
    const maxSeconds = Math.max(timelineData.length, 1);
    let maxWpm = 0;
    timelineData.forEach(d => {
      if (d.wpm > maxWpm) maxWpm = d.wpm;
      if (d.rawWpm > maxWpm) maxWpm = d.rawWpm;
    });
    maxWpm = Math.max(maxWpm + 10, 40); // at least 40 scale

    // Y Axis Grid & Labels
    const yGridSteps = 4;
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    this.ctx.font = '11px JetBrains Mono, monospace';
    this.ctx.textAlign = 'right';
    this.ctx.lineWidth = 1;

    for (let i = 0; i <= yGridSteps; i++) {
      const val = Math.round((maxWpm / yGridSteps) * i);
      const y = padding.top + chartHeight - (val / maxWpm) * chartHeight;

      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, y);
      this.ctx.lineTo(width - padding.right, y);
      this.ctx.stroke();

      this.ctx.fillText(val.toString(), padding.left - 8, y + 4);
    }

    // X Axis Grid & Labels (Seconds)
    this.ctx.textAlign = 'center';
    const xStepCount = Math.min(timelineData.length, 8);
    const xInterval = Math.ceil(timelineData.length / xStepCount) || 1;

    for (let sec = 1; sec <= timelineData.length; sec += xInterval) {
      const x = padding.left + ((sec - 1) / (maxSeconds - 1 || 1)) * chartWidth;
      this.ctx.fillText(`${sec}s`, x, height - padding.bottom + 18);
    }

    // Colors from CSS theme or fallback
    const style = getComputedStyle(document.documentElement);
    const primaryColor = style.getPropertyValue('--primary').trim() || '#e2b714';
    const rawColor = style.getPropertyValue('--text-muted').trim() || '#646669';
    const errorColor = '#f43f5e';

    // 1. Draw Raw WPM (dotted/dashed line)
    this.drawLine(
      timelineData.map(d => d.rawWpm),
      maxWpm,
      padding,
      chartWidth,
      chartHeight,
      rawColor,
      [4, 4],
      false
    );

    // 2. Draw Net WPM (solid vibrant curve with gradient area)
    this.drawLine(
      timelineData.map(d => d.wpm),
      maxWpm,
      padding,
      chartWidth,
      chartHeight,
      primaryColor,
      [],
      true
    );

    // 3. Draw Error markers
    timelineData.forEach((d, idx) => {
      if (d.errors > 0) {
        const x = padding.left + (idx / (maxSeconds - 1 || 1)) * chartWidth;
        const y = padding.top + chartHeight - (d.wpm / maxWpm) * chartHeight;

        this.ctx.beginPath();
        this.ctx.arc(x, y, 4, 0, Math.PI * 2);
        this.ctx.fillStyle = errorColor;
        this.ctx.fill();
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();

        // Small 'x' or count above
        this.ctx.fillStyle = errorColor;
        this.ctx.font = 'bold 9px monospace';
        this.ctx.fillText(`×${d.errors}`, x, y - 8);
      }
    });
  }

  drawLine(dataPoints, maxVal, padding, chartWidth, chartHeight, strokeColor, dashArray, fillGradient) {
    if (dataPoints.length === 0) return;
    const len = dataPoints.length;

    const points = dataPoints.map((val, idx) => ({
      x: padding.left + (idx / (len - 1 || 1)) * chartWidth,
      y: padding.top + chartHeight - (val / maxVal) * chartHeight
    }));

    // Draw Line
    this.ctx.save();
    this.ctx.setLineDash(dashArray);
    this.ctx.strokeStyle = strokeColor;
    this.ctx.lineWidth = 2.5;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.beginPath();
    this.ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
      // Smooth curve using midpoint quadratic curve
      const xc = (points[i - 1].x + points[i].x) / 2;
      const yc = (points[i - 1].y + points[i].y) / 2;
      this.ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
    }
    if (points.length > 1) {
      const last = points[points.length - 1];
      this.ctx.lineTo(last.x, last.y);
    }
    this.ctx.stroke();
    this.ctx.restore();

    // Area Gradient under curve if specified
    if (fillGradient && points.length > 1) {
      const grad = this.ctx.createLinearGradient(0, padding.top, 0, padding.top + chartHeight);
      grad.addColorStop(0, strokeColor + '40'); // 25% opacity
      grad.addColorStop(1, strokeColor + '00'); // 0% opacity

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const xc = (points[i - 1].x + points[i].x) / 2;
        const yc = (points[i - 1].y + points[i].y) / 2;
        this.ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
      }
      const last = points[points.length - 1];
      this.ctx.lineTo(last.x, last.y);
      this.ctx.lineTo(last.x, padding.top + chartHeight);
      this.ctx.lineTo(points[0].x, padding.top + chartHeight);
      this.ctx.closePath();
      this.ctx.fillStyle = grad;
      this.ctx.fill();
      this.ctx.restore();
    }
  }
}

// Lightweight Confetti Particle Engine for High Scores
class ConfettiCannon {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.particles = [];
    this.animationFrame = null;
  }

  fire(duration = 2500) {
    if (!this.canvas || !this.ctx) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;

    const colors = ['#e2b714', '#38bdf8', '#4ade80', '#f43f5e', '#a855f7', '#fb923c'];
    this.particles = [];

    for (let i = 0; i < 120; i++) {
      this.particles.push({
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.45,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.7) * 14 - 3,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rSpeed: (Math.random() - 0.5) * 10,
        opacity: 1,
        decay: Math.random() * 0.008 + 0.006
      });
    }

    const startTime = performance.now();
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      let alive = false;
      this.particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35; // gravity
        p.rotation += p.rSpeed;
        p.opacity -= p.decay;

        if (p.opacity > 0) {
          alive = true;
          this.ctx.save();
          this.ctx.translate(p.x, p.y);
          this.ctx.rotate((p.rotation * Math.PI) / 180);
          this.ctx.fillStyle = p.color;
          this.ctx.globalAlpha = Math.max(0, p.opacity);
          this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          this.ctx.restore();
        }
      });

      if (alive && elapsed < duration) {
        this.animationFrame = requestAnimationFrame(animate);
      } else {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    };

    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    this.animationFrame = requestAnimationFrame(animate);
  }
}
