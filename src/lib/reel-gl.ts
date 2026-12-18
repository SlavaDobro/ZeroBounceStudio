/**
 * WebGL drawing for the reel: every panel is a strip of thin quads with its picture.
 * While the reel moves fast the band pinches toward the middle (bend) and the colour channels
 * split along the motion (shift); at rest it is a flat row of pictures, pixel for pixel.
 */
const VS = `#version 300 es
in vec2 aPos;
uniform vec4 uRect;     // panel: x, y, width, height in CSS px inside the canvas
uniform vec2 uCanvas;   // canvas size in CSS px
uniform vec3 uBand;     // band centre x, centre y, half width
uniform float uBend;
out vec2 vUv;
void main() {
	vec2 p = uRect.xy + aPos * uRect.zw;
	float xn = clamp((p.x - uBand.x) / uBand.z, -1.35, 1.35);
	p.y = uBand.y + (p.y - uBand.y) * (1.0 - uBend * (1.0 - xn * xn));
	vUv = aPos;
	vec2 clip = p / uCanvas * 2.0 - 1.0;
	gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uShift;
out vec4 color;
void main() {
	vec2 d = vec2(uShift, 0.0);
	vec4 c = texture(uTex, vUv);
	color = vec4(texture(uTex, vUv + d).r, c.g, texture(uTex, vUv - d).b, 1.0);
}`;

const SEGMENTS = 32;

export type Panel = { x: number; y: number; w: number; h: number; tex: number };

export function createReelGL(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext('webgl2', {
		alpha: true,
		antialias: true,
		premultipliedAlpha: true
	});
	if (!gl) return null;

	const shader = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? '');
		return s;
	};
	const prog = gl.createProgram()!;
	gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
	gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
	gl.useProgram(prog);

	const verts = new Float32Array((SEGMENTS + 1) * 4);
	for (let i = 0; i <= SEGMENTS; i++) verts.set([i / SEGMENTS, 0, i / SEGMENTS, 1], i * 4);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
	const aPos = gl.getAttribLocation(prog, 'aPos');
	gl.enableVertexAttribArray(aPos);
	gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

	const u = (n: string) => gl.getUniformLocation(prog, n);
	const uRect = u('uRect');
	const uCanvas = u('uCanvas');
	const uBand = u('uBand');
	const uBend = u('uBend');
	const uShift = u('uShift');

	const textures: (WebGLTexture | null)[] = [];

	return {
		/** Upload a decoded picture as texture `i`. */
		texture(i: number, img: HTMLImageElement) {
			const t = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, t);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			textures[i] = t;
		},
		/** Canvas size in CSS px and device pixel ratio. */
		resize(w: number, h: number, dpr: number) {
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(uCanvas, w, h);
		},
		draw(panels: Panel[], band: [number, number, number], bend: number, shift: number) {
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.uniform3f(uBand, band[0], band[1], band[2]);
			gl.uniform1f(uBend, bend);
			gl.uniform1f(uShift, shift);
			for (const p of panels) {
				const t = textures[p.tex];
				if (!t) continue;
				gl.bindTexture(gl.TEXTURE_2D, t);
				gl.uniform4f(uRect, p.x, p.y, p.w, p.h);
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2);
			}
		}
	};
}
