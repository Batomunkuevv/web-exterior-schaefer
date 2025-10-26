declare module "*.json" {
    interface CameraFrame {
        frame: number;
        position: { x: number; y: number; z: number };
        direction: { x: number; y: number; z: number };
        fov: number;
    }

    interface CameraData {
        camera: string;
        frames: CameraFrame[];
    }

    const value: CameraData;
    export default value;
}