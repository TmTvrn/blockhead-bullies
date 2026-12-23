// What the camera can see. Nobody is painted who is not in the picture.
import * as T from 'three';

export class Sight {
  constructor() {
    this.view = new T.Frustum();
    this.all = new T.Matrix4();
    this.ball = new T.Sphere();
  }

  look(camera) {
    this.view.setFromProjectionMatrix(this.all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  }

  sees(x, y, z, r) {
    this.ball.center.set(x, y, z);
    this.ball.radius = r;
    return this.view.intersectsSphere(this.ball);
  }
}
