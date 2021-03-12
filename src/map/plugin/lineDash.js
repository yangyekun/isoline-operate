'use strict';

//低层级虚线变实线，解决放大后虚线导致的，页面卡顿问题

/* ol.style.Stroke.prototype.setLineDash = function(lineDash) {
    console.log(111)
    this.lineDash_ = undefined//lineDash;
    this.checksum_ = undefined
} */

ol.render.canvas.Replay.prototype.replay_ = function(context, pixelRatio, transform, viewRotation, skippedFeaturesHash, instructions, featureCallback, opt_hitExtent) {
    var pixelCoordinates;
    if (ol.array.equals(transform, this.renderedTransform_))
        pixelCoordinates = this.pixelCoordinates_;
    else {
        pixelCoordinates = ol.geom.flat.transform.transform2D(this.coordinates, 0, this.coordinates.length, 2, transform, this.pixelCoordinates_);
        ol.transform.setFromArray(this.renderedTransform_, transform);
        ol.DEBUG && console.assert(pixelCoordinates === this.pixelCoordinates_, "pixelCoordinates should be the same as this.pixelCoordinates_")
    }
    var skipFeatures = !ol.obj.isEmpty(skippedFeaturesHash);
    var i = 0;
    var ii = instructions.length;
    var d = 0;
    var dd;
    var localTransform = this.tmpLocalTransform_;
    var resetTransform = this.resetTransform_;
    var prevX, prevY, roundX, roundY;
    var pendingFill = 0;
    var pendingStroke = 0;
    var batchSize = this.instructions != instructions || this.overlaps ? 0 : 200;
    while (i < ii) {
        var instruction = instructions[i];
        var type = (instruction[0]);
        var feature, fill, stroke, text, x, y;
        switch (type) {
        case ol.render.canvas.Instruction.BEGIN_GEOMETRY:
            feature = (instruction[1]);
            if (skipFeatures && skippedFeaturesHash[ol.getUid(feature).toString()] || !feature.getGeometry())
                i = (instruction[2]);
            else if (opt_hitExtent !== undefined && !ol.extent.intersects(opt_hitExtent, feature.getGeometry().getExtent()))
                i = (instruction[2]) + 1;
            else
                ++i;
            break;
        case ol.render.canvas.Instruction.BEGIN_PATH:
            if (pendingFill > batchSize) {
                this.fill_(context, viewRotation);
                pendingFill = 0
            }
            if (pendingStroke > batchSize) {
                context.stroke();
                pendingStroke = 0
            }
            if (!pendingFill && !pendingStroke)
                context.beginPath();
            ++i;
            break;
        case ol.render.canvas.Instruction.CIRCLE:
            ol.DEBUG && console.assert(typeof instruction[1] === "number", "second instruction should be a number");
            d = (instruction[1]);
            var x1 = pixelCoordinates[d];
            var y1 = pixelCoordinates[d + 1];
            var x2 = pixelCoordinates[d + 2];
            var y2 = pixelCoordinates[d + 3];
            var dx = x2 - x1;
            var dy = y2 - y1;
            var r = Math.sqrt(dx * dx + dy * dy);
            context.moveTo(x1 + r, y1);
            context.arc(x1, y1, r, 0, 2 * Math.PI, true);
            ++i;
            break;
        case ol.render.canvas.Instruction.CLOSE_PATH:
            context.closePath();
            ++i;
            break;
        case ol.render.canvas.Instruction.DRAW_IMAGE:
            ol.DEBUG && console.assert(typeof instruction[1] === "number", "second instruction should be a number");
            d = (instruction[1]);
            ol.DEBUG && console.assert(typeof instruction[2] === "number", "third instruction should be a number");
            dd = (instruction[2]);
            var image = (instruction[3]);
            var anchorX = (instruction[4]) * pixelRatio;
            var anchorY = (instruction[5]) * pixelRatio;
            var height = (instruction[6]);
            var opacity = (instruction[7]);
            var originX = (instruction[8]);
            var originY = (instruction[9]);
            var rotateWithView = (instruction[10]);
            var rotation = (instruction[11]);
            var scale = (instruction[12]);
            var snapToPixel = (instruction[13]);
            var width = (instruction[14]);
            if (rotateWithView)
                rotation += viewRotation;
            for (; d < dd; d += 2) {
                x = pixelCoordinates[d] - anchorX;
                y = pixelCoordinates[d + 1] - anchorY;
                if (snapToPixel) {
                    x = Math.round(x);
                    y = Math.round(y)
                }
                if (scale != 1 || rotation !== 0) {
                    var centerX = x + anchorX;
                    var centerY = y + anchorY;
                    ol.transform.compose(localTransform, centerX, centerY, scale, scale, rotation, -centerX, -centerY);
                    context.setTransform.apply(context, localTransform)
                }
                var alpha = context.globalAlpha;
                if (opacity != 1)
                    context.globalAlpha = alpha * opacity;
                var w = width + originX > image.width ? image.width - originX : width;
                var h = height + originY > image.height ? image.height - originY : height;
                context.drawImage(image, originX, originY, w, h, x, y, w * pixelRatio, h * pixelRatio);
                if (opacity != 1)
                    context.globalAlpha = alpha;
                if (scale != 1 || rotation !== 0)
                    context.setTransform.apply(context, resetTransform)
            }
            ++i;
            break;
        case ol.render.canvas.Instruction.DRAW_TEXT:
            ol.DEBUG && console.assert(typeof instruction[1] === "number", "2nd instruction should be a number");
            d = (instruction[1]);
            ol.DEBUG && console.assert(typeof instruction[2] === "number", "3rd instruction should be a number");
            dd = (instruction[2]);
            ol.DEBUG && console.assert(typeof instruction[3] === "string", "4th instruction should be a string");
            text = (instruction[3]);
            ol.DEBUG && console.assert(typeof instruction[4] === "number", "5th instruction should be a number");
            var offsetX = (instruction[4]) * pixelRatio;
            ol.DEBUG && console.assert(typeof instruction[5] === "number", "6th instruction should be a number");
            var offsetY = (instruction[5]) * pixelRatio;
            ol.DEBUG && console.assert(typeof instruction[6] === "number", "7th instruction should be a number");
            rotation = (instruction[6]);
            ol.DEBUG && console.assert(typeof instruction[7] === "number", "8th instruction should be a number");
            scale = (instruction[7]) * pixelRatio;
            ol.DEBUG && console.assert(typeof instruction[8] === "boolean", "9th instruction should be a boolean");
            fill = (instruction[8]);
            ol.DEBUG && console.assert(typeof instruction[9] === "boolean", "10th instruction should be a boolean");
            stroke = (instruction[9]);
            rotateWithView = (instruction[10]);
            if (rotateWithView)
                rotation += viewRotation;
            for (; d < dd; d += 2) {
                x = pixelCoordinates[d] + offsetX;
                y = pixelCoordinates[d + 1] + offsetY;
                if (scale != 1 || rotation !== 0) {
                    ol.transform.compose(localTransform, x, y, scale, scale, rotation, -x, -y);
                    context.setTransform.apply(context, localTransform)
                }
                var lines = (text && text.split("\n"));
                var numLines = lines.length || 0;
                var fontSize, lineY;
                if (numLines > 1) {
                    fontSize = Math.round(context.measureText("M").width * 1.5);
                    lineY = y - (numLines - 1) / 2 * fontSize
                } else {
                    fontSize = 0;
                    lineY = y
                }
                for (var lineIndex = 0; lineIndex < numLines; lineIndex++) {
                    var line = lines[lineIndex];
                    if (stroke)
                        context.strokeText(line, x, lineY);
                    if (fill)
                        context.fillText(line, x, lineY);
                    lineY = lineY + fontSize
                }
                if (scale != 1 || rotation !== 0)
                    context.setTransform.apply(context, resetTransform)
            }
            ++i;
            break;
        case ol.render.canvas.Instruction.END_GEOMETRY:
            if (featureCallback !== undefined) {
                feature = (instruction[1]);
                var result = featureCallback(feature);
                if (result)
                    return result
            }
            ++i;
            break;
        case ol.render.canvas.Instruction.FILL:
            if (batchSize)
                pendingFill++;
            else
                this.fill_(context, viewRotation);
            ++i;
            break;
        case ol.render.canvas.Instruction.MOVE_TO_LINE_TO:
            ol.DEBUG && console.assert(typeof instruction[1] === "number", "2nd instruction should be a number");
            d = (instruction[1]);
            ol.DEBUG && console.assert(typeof instruction[2] === "number", "3rd instruction should be a number");
            dd = (instruction[2]);
            x = pixelCoordinates[d];
            y = pixelCoordinates[d + 1];
            roundX = x + .5 | 0;
            roundY = y + .5 | 0;
            if (roundX !== prevX || roundY !== prevY) {
                context.moveTo(x, y);
                prevX = roundX;
                prevY = roundY
            }
            for (d += 2; d < dd; d += 2) {
                x = pixelCoordinates[d];
                y = pixelCoordinates[d + 1];
                roundX = x + .5 | 0;
                roundY = y + .5 | 0;
                if (d == dd - 2 || roundX !== prevX || roundY !== prevY) {
                    context.lineTo(x, y);
                    prevX = roundX;
                    prevY = roundY
                }
            }
            ++i;
            break;
        case ol.render.canvas.Instruction.SET_FILL_STYLE:
            ol.DEBUG && console.assert(ol.colorlike.isColorLike(instruction[1]), "2nd instruction should be a string, " + "CanvasPattern, or CanvasGradient");
            this.fillOrigin_ = instruction[2];
            if (pendingFill) {
                this.fill_(context, viewRotation);
                pendingFill = 0
            }
            context.fillStyle = (instruction[1]);
            ++i;
            break;
        case ol.render.canvas.Instruction.SET_STROKE_STYLE:
            ol.DEBUG && console.assert(ol.colorlike.isColorLike(instruction[1]), "2nd instruction should be a string, CanvasPattern, or CanvasGradient");
            ol.DEBUG && console.assert(typeof instruction[2] === "number", "3rd instruction should be a number");
            ol.DEBUG && console.assert(typeof instruction[3] === "string", "4rd instruction should be a string");
            ol.DEBUG && console.assert(typeof instruction[4] === "string", "5th instruction should be a string");
            ol.DEBUG && console.assert(typeof instruction[5] === "number", "6th instruction should be a number");
            ol.DEBUG && console.assert(instruction[6], "7th instruction should not be null");
            ol.DEBUG && console.assert(typeof instruction[8] === "number", "9th instruction should be a number");
            var usePixelRatio = instruction[7] !== undefined ? instruction[7] : true;
            var renderedPixelRatio = instruction[8];
            var lineWidth = (instruction[2]);
            if (pendingStroke) {
                context.stroke();
                pendingStroke = 0
            }
            context.strokeStyle = (instruction[1]);
            context.lineWidth = usePixelRatio ? lineWidth * pixelRatio : lineWidth;
            context.lineCap = (instruction[3]);
            context.lineJoin = (instruction[4]);
            context.miterLimit = (instruction[5]);
            if (ol.has.CANVAS_LINE_DASH) {
                var lineDash = (instruction[6]);
                if (usePixelRatio && pixelRatio !== renderedPixelRatio) {
                    lineDash = lineDash.map(function(dash) {
                        return dash * pixelRatio / renderedPixelRatio
                    });
                    instruction[6] = lineDash;
                    instruction[8] = pixelRatio
                }
                if (ol.activeView.getZoom() < 12){
                    context.setLineDash(lineDash)
                }
            }
            prevX = NaN;
            prevY = NaN;
            ++i;
            break;
        case ol.render.canvas.Instruction.SET_TEXT_STYLE:
            ol.DEBUG && console.assert(typeof instruction[1] === "string", "2nd instruction should be a string");
            ol.DEBUG && console.assert(typeof instruction[2] === "string", "3rd instruction should be a string");
            ol.DEBUG && console.assert(typeof instruction[3] === "string", "4th instruction should be a string");
            context.font = (instruction[1]);
            context.textAlign = (instruction[2]);
            context.textBaseline = (instruction[3]);
            ++i;
            break;
        case ol.render.canvas.Instruction.STROKE:
            if (batchSize)
                pendingStroke++;
            else
                context.stroke();
            ++i;
            break;
        default:
            ol.DEBUG && console.assert(false, "Unknown canvas render instruction");
            ++i;
            break
        }
    }
    if (pendingFill)
        this.fill_(context, viewRotation);
    if (pendingStroke)
        context.stroke();
    ol.DEBUG && console.assert(i == instructions.length, "all instructions should be consumed");
    return undefined
}