-- Load JSON functions (for older versions of Max without native JSON support)
-- Use dotNet if needed; here we build JSON manually

-- Prompt for output file
outputFile = getSaveFileName caption:"Export Camera Data (JSON)" types:"JSON (*.json)|*.json|All Files (*.*)|*.*"

if outputFile != undefined do (
    -- Hardcoded camera name
    camName = "Camera001"
    cam = getNodeByName camName
    
    if isValidNode cam and superclassof cam == camera then (
        -- Open file for writing
        fileStream = createFile outputFile

        -- Write beginning of JSON
        format "{\n" to:fileStream
        format "\"camera\": \"%\",\n" cam.name to:fileStream
        format "\"frames\": [\n" to:fileStream

        -- Get frame range
        startFrame = animationRange.start.frame
        endFrame = animationRange.end.frame

        for f = startFrame to endFrame do (
            sliderTime = f

            -- Camera transform and direction
            local tm = cam.transform
            local dir = tm.row3
			local pos = tm.row4
            local fov = cam.fov

            -- Write data for this frame
            format "  {\n" to:fileStream
            format "    \"frame\": %,\n" f to:fileStream
			format "    \"position\": {\"x\": %, \"y\": %, \"z\": %},\n" pos.x pos.y pos.z to:fileStream
            format "    \"direction\": {\"x\": %, \"y\": %, \"z\": %},\n" dir.x dir.y dir.z to:fileStream
            format "    \"fov\": %\n" fov to:fileStream

            if f < endFrame then
                format "  },\n" to:fileStream
            else
                format "  }\n" to:fileStream
        )

        -- Close JSON
        format "]\n" to:fileStream
        format "}\n" to:fileStream

        close fileStream
        messageBox "Camera animation data exported to JSON successfully."
    ) else (
        messageBox "Selected object is not a valid camera."
    )
)
