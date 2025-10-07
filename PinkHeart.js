// Configuration settings for the particle system
var settings = {
  particles: {
    length: 500, // Number of particles to use in the animation
    duration: 2, // Duration of each particle's life in seconds
    velocity: 100, // Initial velocity of particles
    effect: -0.75, // Acceleration effect applied to particles
    size: 30, // Size of the particle image
  },
};

// Polyfill for requestAnimationFrame to ensure cross-browser compatibility for smooth animations
(function() {
  let b = 0;
  let c = ["ms", "moz", "webkit", "o"];
  for (var a = 0; a < c.length && !window.requestAnimationFrame; ++a) {
    window.requestAnimationFrame = window[c[a] + "RequestAnimationFrame"];
    window.cancelAnimationFrame =
      window[c[a] + "CancelAnimationFrame"] ||
      window[c[a] + "CancelRequestAnimationFrame"];
  }
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = function(callback) {
      let currTime = new Date().getTime();
      let timeToCall = Math.max(0, 16 - (currTime - b));
      let id = window.setTimeout(function() {
        callback(currTime + timeToCall);
      }, timeToCall);
      b = currTime + timeToCall;
      return id;
    };
  }
  if (!window.cancelAnimationFrame) {
    window.cancelAnimationFrame = function(id) {
      clearTimeout(id);
    };
  }
})();

// Point class - Represents a 2D point with x and y coordinates
class Point {
  constructor(x, y) {
    this.x = (typeof x !== "undefined") ? x : 0;
    this.y = (typeof y !== "undefined") ? y : 0;
  }
  clone() {
    return new Point(this.x, this.y);
  }
}

// Particle class - Represents a single particle in the animation with position, velocity, acceleration, and age
class Particle {
  constructor() {
    this.position = new Point();
    this.velocity = new Point();
    this.acceleration = new Point();
    this.age = 0;
  }
  initialize(x, y, dx, dy) {
    this.position.x = x;
    this.position.y = y;
    this.velocity.x = dx;
    this.velocity.y = dy;
    this.acceleration.x = dx * settings.particles.effect;
    this.acceleration.y = dy * settings.particles.effect;
    this.age = 0;
  }
  update(deltaTime) {
    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    this.velocity.x += this.acceleration.x * deltaTime;
    this.velocity.y += this.acceleration.y * deltaTime;
    this.age += deltaTime;
  }
  draw(ctx, image) {
    function ease(t) {
      return (--t) * t * t + 1;
    }
    let size = image.width * ease(this.age / settings.particles.duration);
    ctx.globalAlpha = 1 - this.age / settings.particles.duration;
    ctx.drawImage(image, this.position.x - size / 2, this.position.y - size / 2, size, size);
  }
}

// Particle pool - Manages a pool of particles for efficient reuse and performance
class ParticlePool {
  constructor(length) {
    this.particles = new Array(length);
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i] = new Particle();
    }
    this.firstActive = 0;
    this.firstFree = 0;
    this.duration = settings.particles.duration;
  }
  add(x, y, dx, dy) {
    this.particles[this.firstFree].initialize(x, y, dx, dy);
    this.firstFree++;
    if (this.firstFree === this.particles.length) this.firstFree = 0;
    if (this.firstActive === this.firstFree) {
      this.firstActive++;
      if (this.firstActive === this.particles.length) this.firstActive = 0;
    }
  }
  update(deltaTime) {
    if (this.firstActive < this.firstFree) {
      for (let i = this.firstActive; i < this.firstFree; i++) {
        this.particles[i].update(deltaTime);
      }
    }
    if (this.firstFree < this.firstActive) {
      for (let i = this.firstActive; i < this.particles.length; i++) {
        this.particles[i].update(deltaTime);
      }
      for (let i = 0; i < this.firstFree; i++) {
        this.particles[i].update(deltaTime);
      }
    }
    while (
      this.firstActive !== this.firstFree &&
      this.particles[this.firstActive].age >= this.duration
    ) {
      this.firstActive++;
      if (this.firstActive === this.particles.length) this.firstActive = 0;
    }
  }
  draw(ctx, image) {
    if (this.firstActive < this.firstFree) {
      for (let i = this.firstActive; i < this.firstFree; i++) {
        this.particles[i].draw(ctx, image);
      }
    }
    if (this.firstFree < this.firstActive) {
      for (let i = this.firstActive; i < this.particles.length; i++) {
        this.particles[i].draw(ctx, image);
      }
      for (let i = 0; i < this.firstFree; i++) {
        this.particles[i].draw(ctx, image);
      }
    }
  }
}

// Drawing the heart - Main function to set up and render the heart-shaped particle animation on the canvas
(function(canvas) {
  let ctx = canvas.getContext("2d");
  let particles = new ParticlePool(settings.particles.length);
  let particleRate = settings.particles.length / settings.particles.duration;
  let time;

  function pointOnHeart(t) {
    return new Point(
      160 * Math.pow(Math.sin(t), 3),
      130 * Math.cos(t) - 50 * Math.cos(2 * t) - 20 * Math.cos(3 * t) - 10 * Math.cos(4 * t) + 25
    );
  }

  let image = (function() {
    let canvas = document.createElement("canvas");
    let ctx = canvas.getContext("2d");
    canvas.width = settings.particles.size;
    canvas.height = settings.particles.size;
    function to(t) {
      let point = pointOnHeart(t);
      point.x = settings.particles.size / 2 + point.x * settings.particles.size / 350;
      point.y = settings.particles.size / 2 - point.y * settings.particles.size / 350;
      return point;
    }
    ctx.beginPath();
    let t = -Math.PI;
    let point = to(t);
    ctx.moveTo(point.x, point.y);
    while (t < Math.PI) {
      t += 0.01;
      point = to(t);
      ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.fillStyle = "#ff5ca2";
    ctx.fill();
    let image = new Image();
    image.src = canvas.toDataURL();
    return image;
  })();

  function render() {
    requestAnimationFrame(render);
    let newTime = new Date().getTime() / 1000;
    let deltaTime = newTime - (time || newTime);
    time = newTime;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let amount = particleRate * deltaTime;
    for (let i = 0; i < amount; i++) {
      let pos = pointOnHeart(Math.PI - 2 * Math.PI * Math.random());
      let dir = pos.clone();
      let len = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
      dir.x /= len;
      dir.y /= len;
      particles.add(canvas.width / 2 + pos.x, canvas.height / 2 - pos.y, dir.x * settings.particles.velocity, -dir.y * settings.particles.velocity);
    }
    particles.update(deltaTime);
    particles.draw(ctx, image);
  }

  function onResize() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  }
  window.onresize = onResize;

  setTimeout(function() {
    onResize();
    render();
  }, 10);
})(document.getElementById("pinkboard"));
