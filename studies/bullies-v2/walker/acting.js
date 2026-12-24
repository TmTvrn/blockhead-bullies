export const makeActing = (me) => ({ pose(s) { me.joints.body.rotation.y = 0.1 * Math.sin(s.time); } });
