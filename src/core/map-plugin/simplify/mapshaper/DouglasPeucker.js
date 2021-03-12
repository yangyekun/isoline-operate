'use strict';

//代码来自mapshaper中的实现
//https://github.com/mbloch/mapshaper/blob/master/src/simplify/mapshaper-dp.js

var DouglasPeucker = {};

export default DouglasPeucker

function apexDistSq(ab2, bc2, ac2) {
    var dist2;
    if (ac2 === 0) {
        dist2 = ab2;
    } else if (ab2 >= bc2 + ac2) {
        dist2 = bc2;
    } else if (bc2 >= ab2 + ac2) {
        dist2 = ab2;
    } else {
        var dval = (ab2 + ac2 - bc2);
        dist2 = ab2 - dval * dval / ac2 * 0.25;
    }
    if (dist2 < 0) {
        dist2 = 0;
    }
    return dist2;
}

function distanceSq(ax, ay, bx, by) {
    var dx = ax - bx,
        dy = ay - by;
    return dx * dx + dy * dy;
}

DouglasPeucker.metricSq = function pointSegDistSq(ax, ay, bx, by, cx, cy) {
    var ab2 = distanceSq(ax, ay, bx, by),
        ac2 = distanceSq(ax, ay, cx, cy),
        bc2 = distanceSq(bx, by, cx, cy);
    return apexDistSq(ab2, ac2, bc2);
};

// @dest array to contain point removal thresholds
// @xx, @yy arrays of x, y coords of a path
// @zz (optional) array of z coords for spherical simplification
//
DouglasPeucker.calcArcData = function (dest, xx, yy) {
    var len = dest.length

    dest[0] = dest[len - 1] = Infinity;
    if (len > 2) {
        procSegment(0, len - 1, 1, Number.MAX_VALUE);
    }

    function procSegment(startIdx, endIdx, depth, distSqPrev) {
        // get endpoint coords
        var ax = xx[startIdx],
            ay = yy[startIdx],
            cx = xx[endIdx],
            cy = yy[endIdx]

        var maxDistSq = 0,
            maxIdx = 0,
            distSqLeft = 0,
            distSqRight = 0,
            distSq;

        for (var i = startIdx + 1; i < endIdx; i++) {
            distSq = DouglasPeucker.metricSq(xx[i], yy[i], ax, ay, cx, cy);

            if (distSq >= maxDistSq) {
                maxDistSq = distSq;
                maxIdx = i;
            }
        }

        // Case -- threshold of parent segment is less than threshold of curr segment
        // Curr max point is assigned parent's threshold, so parent is not removed
        // before child as simplification is increased.
        //
        if (distSqPrev < maxDistSq) {
            maxDistSq = distSqPrev;
        }

        if (maxIdx - startIdx > 1) {
            distSqLeft = procSegment(startIdx, maxIdx, depth + 1, maxDistSq);
        }
        if (endIdx - maxIdx > 1) {
            distSqRight = procSegment(maxIdx, endIdx, depth + 1, maxDistSq);
        }

        // Case -- max point of curr segment is highest-threshold point of an island polygon
        // Give point the same threshold as the next-highest point, to prevent
        // a 3-vertex degenerate ring.
        if (depth == 1 && ax == cx && ay == cy) {
            maxDistSq = Math.max(distSqLeft, distSqRight);
        }

        dest[maxIdx] = Math.sqrt(maxDistSq);
        return maxDistSq;
    }
};