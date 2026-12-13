import "./style.css";
import * as THREE from "three";
import GUI from "lil-gui";
import { SceneLayer, SceneManager } from "./sceneManager";
import type { GPUAmbient } from "./raytracer/gpu/gpu-ambient";
import type { Ambient } from "./raytracer/ambient";
import { degToRad } from "three/src/math/MathUtils.js";
import { STLLoader } from "three/examples/jsm/Addons.js";

const averageFpsCounter = document.getElementById("average fps") as HTMLDivElement;
const instantaneousFpsCounter = document.getElementById("instantaneous fps") as HTMLDivElement;

class Main {
    public static sceneManager: SceneManager;

    private static GPU_ADAPTER: GPUAdapter;
    private static GPU_DEVICE: GPUDevice;
    private static WEBGPU_CONTEXT: GPUCanvasContext;
    private static GPU_TEXTURE_FORMAT: GPUTextureFormat;
    private static initialized: boolean = false;

    public static async init(): Promise<void> {
        if (this.initialized) {
            console.warn("Cannot initialize the app twice.");
            return;
        }

        if (!navigator.gpu) {
            throw new Error("GPU not available in this browser.");
        }

        const adapter = await navigator.gpu.requestAdapter();
        if (!adapter) {
            throw new Error("Adapter cannot be found.");
        }
        this.GPU_ADAPTER = adapter;

        const device = await adapter.requestDevice();
        if (!device) {
            throw new Error("Device cannot be found.");
        }
        this.GPU_DEVICE = device;
        this.GPU_DEVICE.addEventListener("uncapturederror", (event) => {
            console.error("My custom WebGPU error:", event.error);
        });

        const gameCanvas = document.getElementById("game-view") as HTMLCanvasElement;
        const context = gameCanvas.getContext("webgpu");
        if (!context) {
            throw new Error("WebGPU not supported.");
        }
        this.WEBGPU_CONTEXT = context;

        this.GPU_TEXTURE_FORMAT = navigator.gpu.getPreferredCanvasFormat();

        context.configure({
            device: this.GPU_DEVICE,
            format: this.GPU_TEXTURE_FORMAT,
            alphaMode: "opaque",
        });

        const editorCanvas = document.getElementById("editor-view") as HTMLCanvasElement;
        this.sceneManager = new SceneManager(this.GPU_DEVICE, this.WEBGPU_CONTEXT, this.GPU_TEXTURE_FORMAT, editorCanvas, gameCanvas);

        this.initialized = true;
    }

    public static initUI(): void {
        const gui = createSkyGUI(this.sceneManager);
    }
}

await Main.init();
Main.initUI();

createRoom();
// createReflectiveSphere();
// createRefractiveSphere();
// createMirror();
// createAOCubes();
// createReflectingObjects();
// createManyCubes();
// createManyLights();

const loader = new STLLoader();
const buildingGeometry = await loader.loadAsync( 'models/stl/building.stl' );
const buildingMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xf0f0f0,
        roughness: 0.9,
        metalness: 0.0,
        emissiveIntensity: 0.0,
        ior: 0.0,
    });
const building = new THREE.Mesh( buildingGeometry, buildingMaterial );
building.rotateX(degToRad(-90));
building.position.setY(-2.6);
building.position.setX(-30);
Main.sceneManager.addObject( building );

const neighborhoodGeometry = await loader.loadAsync( 'models/stl/neighborhood.stl' );
const neighborhoodMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xf0f0f0,
        roughness: 0.9,
        metalness: 0.0,
        emissiveIntensity: 0.0,
        ior: 0.0,
    });
const neighborhood = new THREE.Mesh( neighborhoodGeometry, neighborhoodMaterial );
neighborhood.rotateX(degToRad(-90));
neighborhood.position.setY(-2.6);
neighborhood.position.setX(-30);
Main.sceneManager.addObject( neighborhood );

let lastTime = 0;
let fpsHistoric: number[] = [];
var fpsHistoricIndex = 0;

const loop = (time: number) => {
    requestAnimationFrame(loop);

    const deltaTime = (time - lastTime) / 1000;
    const fps = 1000 / (time - lastTime);
    fpsHistoric[fpsHistoricIndex] = fps;
    fpsHistoricIndex++;
    if (fpsHistoricIndex >= 15) {
        fpsHistoricIndex = 0;
    }

    const avgFps = fpsHistoric.reduce((a, b) => a + b, 0) / fpsHistoric.length;

    Main.sceneManager.animate(deltaTime);

    averageFpsCounter.innerText = avgFps.toFixed(0) + " Average FPS";
    instantaneousFpsCounter.innerText = fps.toFixed(0) + " Instantaneous FPS";

    lastTime = time;
    // const sunDirection = new THREE.Vector3(Math.sin(time * 0.001), 1.0, Math.cos(time * 0.001)).normalize();
    // const sunDirection = new THREE.Vector3(1.0, Math.sin(time * 0.001), 1.0).normalize();
    // Main.sceneManager.gameRayTracerRenderer.gpuScene?.gpuAmbient.setSunDirection(sunDirection);
};

loop(0);

function createRoom() {
    const groundGeometry = new THREE.CircleGeometry(1000, 4);
    const ground = new THREE.Mesh(
        groundGeometry,
        new THREE.MeshPhysicalMaterial({
            color: 0xf0f0f0,
            roughness: 0.5,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    ground.position.set(0, -2.55, 0);
    ground.rotateX(THREE.MathUtils.degToRad(-90));
    Main.sceneManager.addObject(ground, SceneLayer.Game, SceneLayer.Editor);

    // const baseGeometry = new THREE.BoxGeometry(5, 0.1, 5);
    // const floor = new THREE.Mesh(
    //     baseGeometry,
    //     new THREE.MeshPhysicalMaterial({
    //         color: 0xf0f0f0,
    //         roughness: 1.0,
    //         metalness: 0.0,
    //         emissiveIntensity: 0.0,
    //         ior: 0.0,
    //     }),
    // );
    // floor.position.set(0, -2.5, 0);

    // Main.sceneManager.addObject(floor, SceneLayer.Game, SceneLayer.Editor);

    // const ceiling = new THREE.Mesh(
    //     baseGeometry,
    //     new THREE.MeshPhysicalMaterial({
    //         color: 0xffffff,
    //         roughness: 0.5,
    //         metalness: 0.0,
    //         emissiveIntensity: 0.0,
    //         ior: 0.0,
    //     }),
    // );
    // ceiling.position.set(0, 2.5, 0);

    // Main.sceneManager.addObject(ceiling, SceneLayer.Game, SceneLayer.Editor);

    // const right = new THREE.Mesh(
    //     baseGeometry,
    //     new THREE.MeshPhysicalMaterial({
    //         color: 0xff0000,
    //         roughness: 0.2,
    //         metalness: 0.0,
    //         emissiveIntensity: 0.0,
    //         ior: 0.0,
    //     }),
    // );
    // right.position.set(2.5, 0, 0);
    // right.rotateZ(THREE.MathUtils.degToRad(90));

    // Main.sceneManager.addObject(right, SceneLayer.Game, SceneLayer.Editor);

    // const left = new THREE.Mesh(
    //     baseGeometry,
    //     new THREE.MeshPhysicalMaterial({
    //         color: 0x00ff00,
    //         roughness: 1.0,
    //         metalness: 0.0,
    //         emissiveIntensity: 0.0,
    //         ior: 0.0,
    //     }),
    // );
    // left.position.set(-2.5, 0, 0);
    // left.rotateZ(THREE.MathUtils.degToRad(90));

    // Main.sceneManager.addObject(left, SceneLayer.Game, SceneLayer.Editor);

    // const back = new THREE.Mesh(
    //     baseGeometry,
    //     new THREE.MeshPhysicalMaterial({
    //         color: 0xf0f0f0,
    //         roughness: 1.0,
    //         metalness: 0.0,
    //         emissiveIntensity: 0.0,
    //         ior: 0.0,
    //     }),
    // );
    // back.position.set(0, 0, -2.5);
    // back.rotateX(THREE.MathUtils.degToRad(90));

    // Main.sceneManager.addObject(back, SceneLayer.Game, SceneLayer.Editor);

    // const front = new THREE.Mesh(
    //     new THREE.BoxGeometry(5, 0.1, 5),
    //     new THREE.MeshPhysicalMaterial({
    //         color: 0xeeeeee,
    //         roughness: 0.5,
    //         metalness: 0.0,
    //         emissiveIntensity: 0.0,
    //         ior: 0.0,
    //     }),
    // );
    // front.position.set(0, 0, 2.5);
    // front.rotateX(THREE.MathUtils.degToRad(90));

    // Main.sceneManager.addObject(front, SceneLayer.Game, SceneLayer.Editor);
}

function createAOCubes() {
    const lightCube = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.5),
        new THREE.MeshPhysicalMaterial({
            color: 0xf0f0f0,
            roughness: 0.2,
            metalness: 0.0,
            emissiveIntensity: 1.0,
            ior: 0.0,
        }),
    );
    lightCube.position.set(0.0, 1.0, 0.0);
    Main.sceneManager.addObject(lightCube, SceneLayer.Game, SceneLayer.Editor);

    const cube = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 2.0, 2.0),
        new THREE.MeshPhysicalMaterial({
            color: 0xf0f0f0,
            roughness: 0.5,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    cube.position.set(0.0, -1.0, 0.0);
    Main.sceneManager.addObject(cube, SceneLayer.Game, SceneLayer.Editor);
}

function createReflectingObjects() {
    const cube = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 2.0, 2.0),
        new THREE.MeshPhysicalMaterial({
            color: 0x101010,
            roughness: 0.0,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    cube.position.set(1.0, -1.5, 0.0);
    cube.rotateY(degToRad(15));
    Main.sceneManager.addObject(cube, SceneLayer.Game, SceneLayer.Editor);

    const cube2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 64, 64),
        new THREE.MeshPhysicalMaterial({
            color: 0x0000f0,
            roughness: 0.5,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    cube2.position.set(-1.0, -1.95, 1.0);
    cube2.rotateY(degToRad(-15));
    Main.sceneManager.addObject(cube2, SceneLayer.Game, SceneLayer.Editor);

    const cube3 = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 1.0, 1.0),
        new THREE.MeshPhysicalMaterial({
            color: 0xffbb00,
            roughness: 0.5,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    cube3.position.set(0.0, -1.92, 4.0);
    cube3.rotateY(degToRad(45));
    cube3.rotateZ(degToRad(15));
    Main.sceneManager.addObject(cube3, SceneLayer.Game, SceneLayer.Editor);
}

function createReflectiveSphere() {
    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 16, 16),
        new THREE.MeshPhysicalMaterial({
            color: 0x101010,
            roughness: 0.0,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    sphere.position.set(0, 0, -1.0);
    Main.sceneManager.addObject(sphere, SceneLayer.Game, SceneLayer.Editor);

    const plafon = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.01, 1.0), new THREE.MeshPhysicalMaterial({ color: 0xf0f0f0, emissive: 0xf0f0f0, emissiveIntensity: 1.0 }));
    plafon.position.set(0, 2.445, 0);
    Main.sceneManager.addObject(plafon, SceneLayer.Game, SceneLayer.Editor);
}

function createRefractiveSphere() {
    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 16, 16),
        new THREE.MeshPhysicalMaterial({
            color: 0xff00ff,
            roughness: 0.1,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    sphere.position.set(0, 0.55, -1.0);
    Main.sceneManager.addObject(sphere, SceneLayer.Game, SceneLayer.Editor);

    // const mirror = new THREE.Mesh(
    //     new THREE.BoxGeometry(4.0, 4.0, 0.05),
    //     new THREE.MeshPhysicalMaterial({
    //         color: 0xaaaaaa,
    //         roughness: 0.0,
    //         metalness: 0.0,
    //         emissiveIntensity: 0.0,
    //         ior: 2.417,
    //     }),
    // );
    // mirror.rotateX(degToRad(90));
    // Main.sceneManager.addObject(mirror);

    // const plafon = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.01, 3.0), new THREE.MeshPhysicalMaterial({ color: 0xf0f0f0, emissive: 0xf0f0f0, emissiveIntensity: 1.0 }));
    // plafon.position.set(0, 2.445, 0);
    // Main.sceneManager.addObject(plafon, SceneLayer.Game, SceneLayer.Editor);
}

function createMirror() {
    const mirror = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 2.0),
        new THREE.MeshPhysicalMaterial({
            color: 0x000000,
            roughness: 0.0,
            metalness: 0.0,
            emissiveIntensity: 0.0,
            ior: 0.0,
        }),
    );
    mirror.rotateX(degToRad(30));
    mirror.position.set(0, -1.5, 0);
    Main.sceneManager.addObject(mirror);
}

function createManyCubes() {
    for (let x = -3; x < 3; x++) {
        for (let y = -3; y < 3; y++) {
            for (let z = -3; z < 3; z++) {
                const odd = (x + y + z) % 2 !== 0 ? 1.0 : 0.0;
                const cube = new THREE.Mesh(
                    new THREE.SphereGeometry(0.2),
                    new THREE.MeshPhysicalMaterial({
                        color: 0xeeeeee,
                        roughness: 0.8,
                        metalness: 0.0,
                        emissiveIntensity: 0.0,
                        ior: 0.0,
                    }),
                );
                cube.position.set(x / 2 + 0.25, y / 2 + 0.25, z / 2 + 0.25);
                Main.sceneManager.addObject(cube, SceneLayer.Game, SceneLayer.Editor);
            }
        }
    }
}

function createManyLights() {
    for (let x = -1; x < 2; x++) {
        for (let z = -1; z < 2; z++) {
            const plafon = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.01, 1.0), new THREE.MeshPhysicalMaterial({ color: 0xf0f0f0, emissive: 0xf0f0f0, emissiveIntensity: 1.0 }));
            plafon.position.set(x * 1.5, 2.445, z * 1.5);
            Main.sceneManager.addObject(plafon, SceneLayer.Game, SceneLayer.Editor);
        }
    }
}

export function createSkyGUI(sceneManager: SceneManager): GUI {
    const gui = new GUI({ title: "Sky Settings" });

    const params = {
        horizonColor: `#${sceneManager.ambient.horizonColor.getHexString()}`,
        zenithColor: `#${sceneManager.ambient.zenithColor.getHexString()}`,
        fogColor: `#${sceneManager.ambient.fogColor.getHexString()}`,
        fogSpreadness: sceneManager.ambient.fogSpreadness,
        azimuth: 0,
        elevation: 45,
        sunIntensity: sceneManager.ambient.sunIntensity,
    };

    const skyFolder = gui.addFolder("Sky");
    const resetAccumulationEvent = new Event("resetAccumulation");

    skyFolder
        .addColor(params, "zenithColor")
        .name("Zenith Color")
        .onChange((value: string) => {
            const color = new THREE.Color(value);
            sceneManager.setZenithColor(color.r, color.g, color.b);

            window.dispatchEvent(resetAccumulationEvent);
        });

    skyFolder
        .addColor(params, "horizonColor")
        .name("Horizon Color")
        .onChange((value: string) => {
            const color = new THREE.Color(value);
            sceneManager.setHorizonColor(color.r, color.g, color.b);

            window.dispatchEvent(resetAccumulationEvent);
        });

    skyFolder
        .addColor(params, "fogColor")
        .name("Fog Color")
        .onChange((value: string) => {
            const color = new THREE.Color(value);
            sceneManager.setFogColor(color.r, color.g, color.b);

            window.dispatchEvent(resetAccumulationEvent);
        });

    skyFolder
        .add(params, "fogSpreadness", 1, 100, 0.1)
        .name("Fog Spreadness")
        .onChange((value: number) => {
            sceneManager.setfogSpreadness(value);

            window.dispatchEvent(resetAccumulationEvent);
        });

    const sunFolder = gui.addFolder("Sun");

    const updateDirection = () => {
        const azimuth = THREE.MathUtils.degToRad(params.azimuth);
        const elevation = THREE.MathUtils.degToRad(params.elevation);

        const direction = new THREE.Vector3(Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth)).normalize();

        sceneManager.setSunDirection(...direction.toArray());

        window.dispatchEvent(resetAccumulationEvent);
    };

    sunFolder.add(params, "elevation", -90, 90, 1).name("Elevation").onChange(updateDirection);

    sunFolder.add(params, "azimuth", 0, 360, 1).name("Horizontal Rotation").onChange(updateDirection);

    sunFolder
        .add(params, "sunIntensity", 1, 10, 0.1)
        .name("Intensity")
        .onChange((value: number) => {
            sceneManager.setSunIntensity(value);

            window.dispatchEvent(resetAccumulationEvent);
        });

    return gui;
}
