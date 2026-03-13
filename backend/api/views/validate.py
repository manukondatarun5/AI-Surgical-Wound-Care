import base64
from io import BytesIO

import cv2
import numpy as np
from PIL import Image, ImageFile

# Ensure truncated images can be loaded
ImageFile.LOAD_TRUNCATED_IMAGES = True

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from api import tflite_classifier
from api.clip_validator import clip_validator
from api.cv_processor import process_specialized_wound

def log_debug(message):
    print(f"[VALIDATE] {message}")


def calculate_blur_score(image_array: np.ndarray) -> float:
    # Ensure RGB for consistent laplacian variance calculation
    if len(image_array.shape) == 3 and image_array.shape[2] == 4:
        image_array = cv2.cvtColor(image_array, cv2.COLOR_RGBA2RGB)
    gray = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY) if len(image_array.shape) == 3 else image_array
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


@api_view(['POST'])
def validate_image(request):
    """Validate image for blur and wound detection using local models ONLY."""
    try:
        image_data = request.data.get('image_data', '')
        if not image_data:
            return Response({"success": False, "error": "No image data provided"}, status=status.HTTP_400_BAD_REQUEST)

        if ',' in image_data:
            image_data_b64 = image_data.split(',')[1]
        else:
            image_data_b64 = image_data

        image_bytes = base64.b64decode(image_data_b64)

        # ── Step 0: CLIP validation (Quick categorization) ──────────────────
        clip_category, clip_conf = clip_validator.classify(image_bytes)
        log_debug(f"CLIP categorizer: {clip_category} ({clip_conf:.1f}%)")
        
        if clip_category in ["normal_skin", "no_wound"] and clip_conf > 85:
            return Response({
                "success": True,
                "is_valid": False,
                "is_blur": False,
                "has_wound": False,
                "is_healed": False,
                "blur_score": 0,
                "wound_confidence": 0,
                "message": "No active wound detected. Please upload a clear photo of the wound area.",
            })

        # ── Step 0.1: Specialized CV Analysis (Stitches/Scars) ──────────────
        cv_metrics = None
        if clip_category in ["sutured_wound", "scar"] and clip_conf > 60:
            log_debug(f"Triggering specialized CV analysis for: {clip_category}")
            cv_metrics = process_specialized_wound(image_bytes, clip_category)

        pil_image = Image.open(BytesIO(image_bytes))
        image_array = np.array(pil_image)

        # ── Step 1: Blur check ──────────────────────────────────────────────
        blur_score = calculate_blur_score(image_array)
        BLUR_THRESHOLD = 25.0   
        is_blur = blur_score < BLUR_THRESHOLD

        log_debug(f"Blur score: {blur_score:.2f} (threshold={BLUR_THRESHOLD}, is_blur={is_blur})")

        if is_blur:
            return Response({
                "success": True,
                "is_valid": False,
                "is_blur": True,
                "has_wound": False,
                "is_healed": False,
                "blur_score": blur_score,
                "wound_confidence": 0,
                "message": "Image is too blurry. Please retake the photo in good lighting.",
            })

        # ── Step 2: TFLite classification ───────────────────────────
        tflite_result = None
        try:
            tflite_result = tflite_classifier.classify_image(image_bytes)
            log_debug(f"TFLite classification: {tflite_result['wound_type']} ({tflite_result['confidence']}%)")
        except Exception as e:
            log_debug(f"TFLite failed: {e}")

        # ── Step 3: Decision based on local models ──────────────────────────
        has_wound = False
        is_healed = False
        wound_confidence = clip_conf
        
        # Determine presence based on CLIP
        if clip_category in ["open_wound", "sutured_wound", "scar", "burn_wound", "healed_wound"]:
            has_wound = True
            if clip_category in ["scar", "healed_wound"]:
                is_healed = True
        
        # Override with TFLite if confident
        if tflite_result and tflite_result['confidence'] > 50:
            if tflite_result['wound_type'] != "Normal Healing":
                has_wound = True
            wound_confidence = max(wound_confidence, tflite_result['confidence'])

        # Final decision
        is_valid = True
        if clip_category in ["normal_skin", "no_wound"] and not has_wound:
            # If CLIP is very confident it's NOT a wound
            is_valid = False
            message = "This appears to be healthy skin or no wound. Please ensure the wound is clearly visible."
        elif is_healed:
            message = "This appears to be a healed scar. No active wound analysis needed."
        else:
            message = "Wound detected. Proceeding with analysis." if has_wound else "Image accepted."

        log_debug(f"Final validation: is_valid={is_valid}, has_wound={has_wound}, is_healed={is_healed}, message={message}")

        if cv_metrics and "mask" in cv_metrics:
            del cv_metrics["mask"]

        return Response({
            "success": True,
            "is_valid": is_valid,
            "is_blur": is_blur,
            "has_wound": has_wound,
            "is_healed": is_healed,
            "blur_score": blur_score,
            "wound_confidence": wound_confidence,
            "message": message,
            "cv_analysis": cv_metrics
        })

    except Exception as e:
        log_debug(f"validate_image error: {e}")
        return Response({
            "success": True,
            "is_valid": True,
            "is_blur": False,
            "has_wound": True,
            "is_healed": False,
            "blur_score": 999,
            "wound_confidence": 50,
            "message": "Proceeding with analysis.",
        })

