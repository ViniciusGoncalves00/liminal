
import * as THREE from "three";

export interface FirstPersonControlsOptions {
    movementSpeed?: number;
    lookSensitivity?: number;
    verticalMovement?: boolean;
    minPolarAngle?: number;
    maxPolarAngle?: number;
    pointerLock?: boolean;
}

export class FirstPersonControls {
    public readonly camera: THREE.PerspectiveCamera;
    public readonly domElement: HTMLElement;

    public movementSpeed: number = 10.0;
    public lookSensitivity: number = 0.005;
    public verticalMovement: boolean = true;

    public minPolarAngle: number = 0.01;
    public maxPolarAngle: number = Math.PI - 0.01;

    public pointerLock: boolean = true;
    public enabled: boolean = true;

    private readonly keys: Set<string> = new Set();

    private readonly direction = new THREE.Vector3();
    private readonly forward = new THREE.Vector3();
    private readonly right = new THREE.Vector3();

    private readonly euler = new THREE.Euler(
        0,
        0,
        0,
        "YXZ"
    );

    private isPointerLocked: boolean = false;

    public constructor(
        camera: THREE.PerspectiveCamera,
        domElement: HTMLElement,
        options: FirstPersonControlsOptions = {}
    ) {
        this.camera = camera;
        this.domElement = domElement;

        Object.assign(this, options);

        this.euler.setFromQuaternion(camera.quaternion);

        this.connect();
    }

    // --------------------------------------------------
    // Event handlers
    // --------------------------------------------------

    private readonly onKeyDown = (event: KeyboardEvent): void => {
        if (!this.enabled) return;

        this.keys.add(event.code);
    };

    private readonly onKeyUp = (event: KeyboardEvent): void => {
        this.keys.delete(event.code);
    };

    private readonly onMouseMove = (event: MouseEvent): void => {
        if (!this.enabled) return;

        if (this.pointerLock && !this.isPointerLocked) return;

        this.euler.setFromQuaternion(this.camera.quaternion);

        this.euler.y -= event.movementX * this.lookSensitivity;
        this.euler.x -= event.movementY * this.lookSensitivity;

        this.euler.x = THREE.MathUtils.clamp(
            this.euler.x,
            this.minPolarAngle - Math.PI / 2,
            this.maxPolarAngle - Math.PI / 2
        );

        this.camera.quaternion.setFromEuler(this.euler);
    };

    private readonly onPointerLockChange = (): void => {
        this.isPointerLocked =
            document.pointerLockElement === this.domElement;
    };

    private readonly onMouseDown = (): void => {
        if (!this.enabled || !this.pointerLock) return;

        this.domElement.requestPointerLock();
    };

    private readonly onBlur = (): void => {
        this.keys.clear();
    };

    // --------------------------------------------------
    // Lifecycle
    // --------------------------------------------------

    public connect(): void {
        window.addEventListener("keydown", this.onKeyDown);
        window.addEventListener("keyup", this.onKeyUp);
        window.addEventListener("blur", this.onBlur);

        this.domElement.addEventListener(
            "mousemove",
            this.onMouseMove
        );

        this.domElement.addEventListener(
            "mousedown",
            this.onMouseDown
        );

        document.addEventListener(
            "pointerlockchange",
            this.onPointerLockChange
        );
    }

    public disconnect(): void {
        window.removeEventListener("keydown", this.onKeyDown);
        window.removeEventListener("keyup", this.onKeyUp);
        window.removeEventListener("blur", this.onBlur);

        this.domElement.removeEventListener(
            "mousemove",
            this.onMouseMove
        );

        this.domElement.removeEventListener(
            "mousedown",
            this.onMouseDown
        );

        document.removeEventListener(
            "pointerlockchange",
            this.onPointerLockChange
        );

        this.keys.clear();
    }

    public dispose(): void {
        this.disconnect();

        if (this.isPointerLocked) {
            document.exitPointerLock();
        }
    }

    // --------------------------------------------------
    // Movement
    // --------------------------------------------------

    public update(deltaTime: number): void {
        if (!this.enabled) return;

        this.direction.set(0, 0, 0);

        const forwardInput =
            Number(this.keys.has("KeyW")) -
            Number(this.keys.has("KeyS"));

        const rightInput =
            Number(this.keys.has("KeyD")) -
            Number(this.keys.has("KeyA"));

        const verticalInput = this.verticalMovement
            ? Number(this.keys.has("KeyE")) -
              Number(this.keys.has("KeyQ"))
            : 0;

        if (
            forwardInput === 0 &&
            rightInput === 0 &&
            verticalInput === 0
        ) {
            return;
        }

        // Forward direction, ignoring camera pitch.
        this.forward.set(0, 0, -1);
        this.forward.applyQuaternion(this.camera.quaternion);
        this.forward.y = 0;
        this.forward.normalize();

        // Right direction.
        this.right.crossVectors(
            this.forward,
            new THREE.Vector3(0, 1, 0)
        );

        this.direction.addScaledVector(
            this.forward,
            forwardInput
        );

        this.direction.addScaledVector(
            this.right,
            rightInput
        );

        this.direction.y += verticalInput;

        this.direction.normalize();

        this.camera.position.addScaledVector(
            this.direction,
            this.movementSpeed * deltaTime
        );
    }

    // --------------------------------------------------
    // Pointer Lock
    // --------------------------------------------------

    public lockPointer(): void {
        if (!this.pointerLock) return;

        this.domElement.requestPointerLock();
    }

    public unlockPointer(): void {
        if (this.isPointerLocked) {
            document.exitPointerLock();
        }
    }
}
